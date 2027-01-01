import { readFileSync } from "node:fs";
import { expect, test, type APIRequestContext } from "@playwright/test";

const ACCESS = "http://127.0.0.1:8799";
const SITE = "http://localhost:8787";
const LISTS = ["categories", "products", "works", "services"];
const API = "/admin/api";

async function token(request: APIRequestContext, query = ""): Promise<string> {
  return (await request.get(`${ACCESS}/token?${query}`)).text();
}

const signedIn = async (request: APIRequestContext) => ({ "Cf-Access-Jwt-Assertion": await token(request), Origin: SITE });

const sofa = {
  categoryId: 7, name: "E2E sofa", tag: "SOFA-901", description: "For a test.", price: 100, photos: ["stock-sofa-grey"], visible: true,
};

function photoForm(small = "stock-kitchen-800", large = "stock-kitchen-1600") {
  const file = (name: string) => ({ name: "p.webp", mimeType: "image/webp", buffer: readFileSync(`site/media/photos/${name}.webp`) });
  return { small: file(small), large: file(large) };
}

async function everything(request: APIRequestContext): Promise<string> {
  const headers = await signedIn(request);
  const answers = await Promise.all([...LISTS, "contact", "content"].map((name) => request.get(`${API}/${name}`, { headers })));
  for (const answer of answers) expect(answer.status()).toBe(200);
  return JSON.stringify(await Promise.all(answers.map((answer) => answer.json())));
}

test("a visitor who is not signed in cannot read or change any admin data", async ({ request }) => {
  const before = await everything(request);
  const now = Math.floor(Date.now() / 1000);
  const good = await token(request);
  const unsigned = `${Buffer.from('{"alg":"none"}').toString("base64url")}.${good.split(".")[1]}.`;
  const logins: Record<string, Record<string, string>> = {
    "no token": {},
    "a made-up token": { "Cf-Access-Jwt-Assertion": "abc.def.ghi" },
    "an unsigned token": { "Cf-Access-Jwt-Assertion": unsigned },
    "a token signed by someone else": { "Cf-Access-Jwt-Assertion": await token(request, "key=stranger") },
    "a token for another app": { "Cf-Access-Jwt-Assertion": await token(request, "aud=other") },
    "a token from another team": { "Cf-Access-Jwt-Assertion": await token(request, "iss=https://other.cloudflareaccess.com") },
    "an expired token": { "Cf-Access-Jwt-Assertion": await token(request, `exp=${now - 60}`) },
    "a token without an email": { "Cf-Access-Jwt-Assertion": await token(request, "email=") },
    "only an email header": { "Cf-Access-Authenticated-User-Email": "owner@example.com" },
  };

  for (const [name, login] of Object.entries(logins)) {
    const headers = { ...login, Origin: SITE };
    const calls = [
      ...[...LISTS, "contact", "content", "stats"].map((path) => request.get(`${API}/${path}`, { headers })),
      ...LISTS.flatMap((path) => [
        request.post(`${API}/${path}`, { headers, data: sofa }),
        request.patch(`${API}/${path}/1`, { headers, data: { visible: false } }),
        request.delete(`${API}/${path}/1`, { headers }),
        request.put(`${API}/${path}/order`, { headers, data: { ids: [2, 1] } }),
      ]),
      request.patch(`${API}/contact`, { headers, data: { siteName: "Hacked" } }),
      request.patch(`${API}/content`, { headers, data: { tagline: "Hacked" } }),
      request.post(`${API}/photos`, { headers, multipart: photoForm() }),
    ];
    for (const answer of await Promise.all(calls)) {
      expect(answer.status(), `${name}: ${answer.url()}`).toBe(401);
      expect(Object.keys(await answer.json()), name).toEqual(["error"]);
    }
  }
  expect(await everything(request)).toBe(before);
});

test("admin pages show nothing to a visitor who is not signed in", async ({ request }) => {
  const login = await signedIn(request);
  // What the server sends inside a page only when it has really built that admin screen.
  const screens = {
    "": '"Dashboard"', "/products": '"resource":"products"', "/categories": '"resource":"categories"',
    "/works": '"resource":"works"', "/services": '"resource":"services"', "/contact": '"ContactScreen"', "/pages": '"ContentScreen"',
  };
  for (const [path, screen] of Object.entries(screens)) {
    const refused = await request.get(`/admin${path}`);
    expect(refused.status(), path).toBe(404);
    expect((await refused.text()).replaceAll("\\", ""), path).not.toContain(screen);

    // The form Next.js asks for when moving between pages. It reports "not found" inside a 200 answer.
    const refusedMove = await (await request.get(`/admin${path}`, { headers: { RSC: "1" } })).text();
    expect(refusedMove, path).toContain("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(refusedMove, path).not.toContain(screen);

    expect((await request.get(`/admin${path}`, { headers: login })).status(), path).toBe(200);
    const move = await (await request.get(`/admin${path}`, { headers: { ...login, RSC: "1" } })).text();
    expect(move, path).toContain(screen);
  }
});

test("the admin screens work with real data", async ({ page, request }) => {
  await page.setExtraHTTPHeaders({ "Cf-Access-Jwt-Assertion": await token(request) });
  await page.goto("/admin/products");
  await expect(page.getByText("Green velvet sofa").first()).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByText(/WhatsApp/).first()).toBeVisible();
});

test("a signed-in owner's edit shows on the public site at once", async ({ request }) => {
  const headers = await signedIn(request);
  const { contact } = await (await request.get(`${API}/contact`, { headers })).json();
  try {
    await request.patch(`${API}/contact`, { headers, data: { siteName: "Edited name" } });
    expect(await (await request.get("/")).text()).toContain("Edited name");
  } finally {
    await request.patch(`${API}/contact`, { headers, data: { siteName: contact.siteName } });
  }

  const created = await request.post(`${API}/products`, { headers, data: sofa });
  expect(created.status()).toBe(201);
  const { item } = await created.json();
  try {
    expect((await (await request.get(`/api/products?ids=${item.id}`)).json())[0].price).toBe(100);
    await request.patch(`${API}/products/${item.id}`, { headers, data: { price: 175 } });
    expect((await (await request.get(`/api/products?ids=${item.id}`)).json())[0].price).toBe(175);
    await request.patch(`${API}/products/${item.id}`, { headers, data: { visible: false } });
    expect(await (await request.get(`/api/products?ids=${item.id}`)).json()).toEqual([]);
  } finally {
    expect((await request.delete(`${API}/products/${item.id}`, { headers })).status()).toBe(200);
  }
});

test("another website cannot use the owner's login", async ({ request }) => {
  const login = { "Cf-Access-Jwt-Assertion": await token(request) };
  for (const headers of [login, { ...login, Origin: "https://evil.example" }, { ...login, Origin: "null" }]) {
    expect((await request.delete(`${API}/products/1`, { headers })).status()).toBe(403);
  }
});

test("uploads accept only photos of the right size", async ({ request }) => {
  const headers = await signedIn(request);
  const upload = (multipart: ReturnType<typeof photoForm>) => request.post(`${API}/photos`, { headers, multipart });

  const saved = await upload(photoForm());
  expect(saved.status()).toBe(201);
  const { photo } = await saved.json();
  const served = await request.get(`/media/${photo}-800.webp`);
  expect(served.headers()["content-type"]).toBe("image/webp");
  expect(await served.body()).toEqual(readFileSync("site/media/photos/stock-kitchen-800.webp"));

  expect((await upload(photoForm("stock-kitchen-1600"))).status()).toBe(400);
  const fake = { name: "p.webp", mimeType: "image/webp", buffer: Buffer.from("<script>alert(1)</script>".padEnd(100)) };
  expect((await upload({ ...photoForm(), small: fake })).status()).toBe(415);
  const huge = { ...fake, buffer: Buffer.alloc(5 * 1024 * 1024) };
  expect((await upload({ ...photoForm(), large: huge })).status()).toBe(413);
  expect((await request.post(`${API}/photos`, { headers, data: { small: "x" } })).status()).toBe(415);
});

test("a page view and a WhatsApp tap are counted", async ({ page, request, context }) => {
  const headers = await signedIn(request);
  const today = async () => (await (await request.get(`${API}/stats`, { headers })).json()).today;
  const before = await today();
  await context.route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp" }));
  await page.goto("/");
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<a id="chat" href="https://wa.me/?text=Hi">Chat</a>'));
  await expect.poll(async () => (await today()).pageViews).toBe(before.pageViews + 1);
  await page.click("#chat");
  await expect.poll(async () => (await today()).whatsappClicks).toBe(before.whatsappClicks + 1);
  expect((await today()).visits).toBe(before.visits + 1);
});

test("public endpoints stop answering a flood", async ({ request }) => {
  const statuses = new Set<number>();
  const headers = { "CF-Connecting-IP": "203.0.113.7" }; // Its own address, so the cart tests are not limited too.
  for (let sent = 0; sent < 700 && !statuses.has(429); sent += 50) {
    const batch = await Promise.all(Array.from({ length: 50 }, () => request.get("/api/products?ids=1", { headers })));
    for (const answer of batch) statuses.add(answer.status());
  }
  expect([...statuses].sort()).toEqual([200, 429]);
});

test("nothing public links to or names the admin panel", async ({ request }) => {
  const found = new Set(["/", "/robots.txt", "/sitemap.xml", "/not-a-page"]);
  // The set grows while it is read, so every page linked from another is visited too.
  for (const path of found) {
    const body = await (await request.get(path)).text();
    expect(body, path).not.toMatch(/\/admin\b/);
    for (const [, href] of body.matchAll(/<a\b[^>]*?\bhref="(\/[^"#?]*)/g)) found.add(href);
    for (const [, address] of body.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)) found.add(address || "/");
  }
});

test("the site's WhatsApp links go to the client's number", async ({ request }) => {
  expect(await (await request.get("/")).text()).toContain("https://wa.me/918310084646?text=");
});
