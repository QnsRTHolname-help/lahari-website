import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

export type AccessConfig = { ACCESS_TEAM_DOMAIN?: string; ACCESS_AUD?: string };
type KeySet = ReturnType<typeof createRemoteJWKSet>;

const keySets = new Map<string, KeySet>();

function keySetFor(teamDomain: string): KeySet {
  let keys = keySets.get(teamDomain);
  if (!keys) {
    keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", teamDomain));
    keySets.set(teamDomain, keys);
  }
  return keys;
}

// The signed-in email, or null. Missing settings, a missing token and a bad token all mean null.
export async function accessEmail(requestHeaders: Headers, config: AccessConfig): Promise<string | null> {
  const token = requestHeaders.get("Cf-Access-Jwt-Assertion");
  const { ACCESS_TEAM_DOMAIN: teamDomain, ACCESS_AUD: audience } = config;
  if (!token || !teamDomain || !audience) return null;
  try {
    const issuer = new URL(teamDomain).origin;
    const { payload } = await jwtVerify(token, keySetFor(issuer), {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp"],
    });
    return typeof payload.email === "string" && payload.email !== "" ? payload.email : null;
  } catch (error) {
    console.warn("Admin login refused:", error instanceof Error ? error.message : error);
    return null;
  }
}

export async function isAdmin(requestHeaders: Headers): Promise<boolean> {
  // Only `next dev`. Every build sets NODE_ENV to production, which removes this line.
  if (process.env.NODE_ENV === "development") return true;
  const { env } = await getCloudflareContext({ async: true });
  return (await accessEmail(requestHeaders, env as AccessConfig)) !== null;
}

// First line of every admin page. A visitor who is not signed in gets a plain "not found".
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin(await headers()))) notFound();
}
