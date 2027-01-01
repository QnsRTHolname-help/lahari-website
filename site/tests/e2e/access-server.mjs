// Stands in for Cloudflare Access in tests: publishes keys, and signs any token a test asks for.
import { createServer } from "node:http";
import { SignJWT, exportJWK, generateKeyPair } from "jose";

const real = await generateKeyPair("RS256");
const stranger = await generateKeyPair("RS256");
const jwk = { ...(await exportJWK(real.publicKey)), kid: "test", alg: "RS256", use: "sig" };

createServer(async (request, response) => {
  const url = new URL(request.url, "http://127.0.0.1:8799");
  if (url.pathname === "/cdn-cgi/access/certs") {
    response.setHeader("Content-Type", "application/json");
    return response.end(JSON.stringify({ keys: [jwk] }));
  }
  if (url.pathname !== "/token") return response.end("ready");
  const get = (name, fallback) => url.searchParams.get(name) ?? fallback;
  const email = get("email", "owner@example.com");
  const token = await new SignJWT(email ? { email } : {})
    .setProtectedHeader({ alg: "RS256", kid: "test" })
    .setIssuer(get("iss", "http://127.0.0.1:8799"))
    .setAudience(get("aud", "test-audience"))
    .setExpirationTime(Number(get("exp", String(Math.floor(Date.now() / 1000) + 600))))
    .sign(get("key", "real") === "real" ? real.privateKey : stranger.privateKey);
  response.end(token);
}).listen(8799, "127.0.0.1");
