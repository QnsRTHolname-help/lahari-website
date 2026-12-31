// Makes the two WebP sizes the website uses, in the browser, so big phone photos upload quickly.
import { AdminError } from "./admin-client";

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024;
const MAX_RESIZED_BYTES = 2 * 1024 * 1024;

async function toWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality / 100));
  if (blob?.type === "image/webp") return blob;
  // Safari can't write WebP and gives a PNG instead.
  const { default: encode } = await import("@jsquash/webp/encode");
  const pixels = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
  return new Blob([await encode(pixels, { quality })], { type: "image/webp" });
}

async function resize(image: ImageBitmap, maxWidth: number): Promise<Blob> {
  const width = Math.min(maxWidth, image.width);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.max(1, Math.round((image.height * width) / image.width));
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  for (const quality of [82, 65, 45]) {
    const blob = await toWebp(canvas, quality);
    if (blob.size <= MAX_RESIZED_BYTES) return blob;
  }
  throw new AdminError("This photo is too detailed to upload. Try a smaller one.");
}

export async function resizePhoto(file: File): Promise<{ small: Blob; large: Blob }> {
  if (!PHOTO_TYPES.includes(file.type)) throw new AdminError("Use a JPG, PNG or WebP photo.");
  if (file.size > MAX_ORIGINAL_BYTES) throw new AdminError("This photo is over 25 MB. Use a smaller one.");
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new AdminError("This photo can't be opened. It may be damaged, so try another one.");
  }
  try {
    return { small: await resize(image, 800), large: await resize(image, 1600) };
  } finally {
    image.close();
  }
}
