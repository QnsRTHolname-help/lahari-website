export class RequestError extends Error {
  constructor(readonly status: number, message: string, readonly fields?: Record<string, string>) {
    super(message);
  }
}

// Browsers always send Origin with a write, so another website cannot use a signed-in owner's login.
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  if (origin === null) return false;
  try {
    return new URL(origin).host === request.headers.get("Host");
  } catch {
    return false;
  }
}

// Reads the body, and stops as soon as it passes the limit, whatever Content-Length claims.
export async function readBody(request: Request, maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  const tooLarge = () => new RequestError(413, "This is too large to save.");
  if (Number(request.headers.get("Content-Length")) > maxBytes) throw tooLarge();
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function mediaType(request: Request): string {
  return (request.headers.get("Content-Type") ?? "").split(";")[0].trim().toLowerCase();
}

export function requireType(request: Request, type: string): void {
  if (mediaType(request) !== type) throw new RequestError(415, `Send this as ${type}.`);
}

export async function readJsonObject(request: Request, maxBytes = 32_000): Promise<Record<string, unknown>> {
  requireType(request, "application/json");
  const body = await readBody(request, maxBytes);
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder().decode(body));
  } catch {
    data = null;
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new RequestError(400, "This request could not be read.");
  }
  return data as Record<string, unknown>;
}

// The address is only a key in Cloudflare's short-lived counter. It is never stored or logged here.
export async function isOverLimit(limiter: RateLimit, request: Request, endpoint: string): Promise<boolean> {
  const address = request.headers.get("CF-Connecting-IP") ?? "unknown";
  return !(await limiter.limit({ key: `${endpoint}:${address}` })).success;
}

export function tooManyRequests(): Response {
  return Response.json({ error: "Too many requests. Try again in a minute." }, { status: 429, headers: { "Retry-After": "60" } });
}
