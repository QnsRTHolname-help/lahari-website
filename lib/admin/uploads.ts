import { RequestError, readBody, requireType } from "../requests";

const MAX_FILE = 2 * 1024 * 1024;
const MAX_HEIGHT = 6000;

// Size of a WebP from its header, or null when the bytes are not a WebP. The name and type a browser sends prove nothing.
export function webpSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 30) return null;
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (ascii(0, 4) !== "RIFF" || ascii(8, 12) !== "WEBP") return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(4, true) + 8 !== bytes.length) return null;
  switch (ascii(12, 16)) {
    case "VP8 ":
      if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) return null;
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    case "VP8L": {
      if (bytes[20] !== 0x2f) return null;
      const bits = view.getUint32(21, true);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    case "VP8X":
      return {
        width: (view.getUint32(24, true) & 0xffffff) + 1,
        height: (view.getUint32(26, true) >>> 8) + 1,
      };
    default:
      return null;
  }
}

async function readPhoto(form: FormData, field: "small" | "large", maxWidth: number): Promise<Uint8Array<ArrayBuffer>> {
  const file = form.get(field);
  if (file === null || typeof file === "string") throw new RequestError(400, "The photo is missing. Choose it again.");
  if (file.size > MAX_FILE) throw new RequestError(413, "This photo is too large. The limit is 2 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const size = webpSize(bytes);
  if (size === null) throw new RequestError(415, "This file is not a photo we can use.");
  if (size.width < 1 || size.width > maxWidth || size.height < 1 || size.height > MAX_HEIGHT) {
    throw new RequestError(400, "This photo has the wrong size. Choose it again.");
  }
  return bytes;
}

// A photo narrower than the target keeps its own width, so 800 and 1600 are upper limits.
// Stores both sizes under a new random key, so an upload can never replace an existing photo.
export async function savePhoto(media: R2Bucket, request: Request): Promise<string> {
  requireType(request, "multipart/form-data");
  const body = await readBody(request, 2 * MAX_FILE + 10_000);
  let form: FormData;
  try {
    form = await new Response(body, { headers: { "Content-Type": request.headers.get("Content-Type") ?? "" } }).formData();
  } catch {
    throw new RequestError(400, "The photo could not be read. Choose it again.");
  }
  const small = await readPhoto(form, "small", 800);
  const large = await readPhoto(form, "large", 1600);
  const photo = `upload-${crypto.randomUUID()}`;
  const options = { httpMetadata: { contentType: "image/webp" } };
  await media.put(`photos/${photo}-1600.webp`, large, options);
  await media.put(`photos/${photo}-800.webp`, small, options);
  return photo;
}
