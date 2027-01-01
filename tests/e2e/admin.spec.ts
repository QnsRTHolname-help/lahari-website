import { expect, test, type Page } from "@playwright/test";

// These tests run against the real API and the local database, signed in as the owner.
test.beforeEach(async ({ page, request }) => {
  const token = await (await request.get("http://127.0.0.1:8799/token")).text();
  await page.setExtraHTTPHeaders({ "Cf-Access-Jwt-Assertion": token });
});

const SCREENS = ["", "/pages", "/products", "/categories", "/works", "/services", "/contact"];

// A real photo-sized picture, made in the page so no file is needed.
async function makePhoto(page: Page, width: number, height: number) {
  const base64 = await page.evaluate(
    ([w, h]) => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const context = canvas.getContext("2d")!;
      context.fillStyle = "teal";
      context.fillRect(0, 0, w, h);
      return canvas.toDataURL("image/jpeg").split(",")[1];
    },
    [width, height],
  );
  return { name: "sofa.jpg", mimeType: "image/jpeg", buffer: Buffer.from(base64, "base64") };
}

for (const path of SCREENS) {
  test(`/admin${path} fits a phone`, async ({ page }) => {
    await page.goto(`/admin${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Loading…")).toHaveCount(0);

    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    const small = await page
      .locator("main :is(button, a, input, select, textarea, summary), header button")
      .evaluateAll((all) =>
        all.filter((el) => el.checkVisibility() && el.getBoundingClientRect().height < 48).map((el) => el.outerHTML.slice(0, 120)),
      );
    expect(small).toEqual([]);
  });
}

test("a product can be added with a photo, edited, moved, hidden and deleted", async ({ page }) => {
  await page.goto("/admin/products");
  await page.getByLabel("Category").selectOption({ label: "Sofas" });
  await page.getByRole("button", { name: "Add product" }).click();

  const form = page.getByRole("dialog", { name: "Add a product" });
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByText("Add at least one photo.")).toBeVisible();

  await form.getByLabel("Photos file").setInputFiles(await makePhoto(page, 3000, 2000));
  const preview = form.getByRole("img", { name: "Photo 1" });
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([800, 533]);

  await form.getByLabel("Name").fill("Teal sofa");
  await form.getByLabel("Product code").fill("sofa-001");
  await form.getByLabel("Price in rupees").fill("1,25,000");
  await expect(form.getByText("Shows as ₹1,25,000")).toBeVisible();
  await form.getByLabel("Description").fill("A teal sofa.");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByText("Another product already uses this code.")).toBeVisible();
  await form.getByLabel("Product code").fill("sofa-003");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Teal sofa added.")).toBeVisible();

  const names = page.getByRole("heading", { level: 3 });
  await expect(names).toHaveText(["Green velvet sofa", "Grey fabric sofa", "Teal sofa"]);
  await page.getByRole("button", { name: "Move Teal sofa up" }).click();
  await expect(names).toHaveText(["Green velvet sofa", "Teal sofa", "Grey fabric sofa"]);
  await expect(page.getByRole("button", { name: "Move Teal sofa up" })).toBeFocused();

  await page.getByRole("button", { name: "Hide Teal sofa" }).click();
  await expect(page.getByText("Teal sofa is now hidden from the website.")).toBeVisible();

  await page.getByRole("button", { name: "Edit Teal sofa" }).click();
  const edit = page.getByRole("dialog", { name: "Edit Teal sofa" });
  await expect(edit.getByLabel("Show on the website")).not.toBeChecked();
  await edit.getByLabel("Price in rupees").fill("90000");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Keep editing" }).click();
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("SOFA-003, ₹90,000")).toBeVisible();

  await page.getByRole("button", { name: "Delete Teal sofa" }).click();
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(names).toHaveCount(3);
  await page.getByRole("button", { name: "Delete Teal sofa" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(names).toHaveText(["Green velvet sofa", "Grey fabric sofa"]);
});

test("photos upload from browsers that can't write WebP, and bad files are explained", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      original.call(this, callback, "image/png");
    };
  });
  await page.goto("/admin/services");
  await page.getByRole("button", { name: "Add service" }).click();
  const input = page.getByLabel("Photo file");
  await input.setInputFiles({ name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
  await expect(page.getByText("notes.jpg: This photo can't be opened.")).toBeVisible();

  await input.setInputFiles(await makePhoto(page, 1200, 900));
  const preview = page.getByRole("img", { name: "Chosen photo" });
  await expect(preview).toBeVisible();
  const type = await preview.evaluate(async (img: HTMLImageElement) => (await (await fetch(img.src)).blob()).type);
  expect(type).toBe("image/webp");
});

test("a category with products inside can't be deleted", async ({ page }) => {
  await page.goto("/admin/categories");
  await page.getByRole("button", { name: "Delete Sofas" }).click();
  await expect(page.getByText("It still has 2 products.")).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true })).toHaveCount(0);
});

test("contact details are checked, tidied and saved", async ({ page }) => {
  await page.goto("/admin/contact");
  await expect(page.getByLabel("WhatsApp number")).toHaveValue("918310084646");
  await page.getByLabel("WhatsApp number").fill("123");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByLabel("WhatsApp number")).toBeFocused();
  await page.getByLabel("WhatsApp number").fill("98765 43210");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Contact details saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("WhatsApp number")).toHaveValue("919876543210");

  await page.getByLabel("WhatsApp number").fill("918310084646");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Contact details saved.")).toBeVisible();
});

test("the menu reaches every screen and the dashboard changes period", async ({ page }) => {
  await page.goto("/admin/contact");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");
  await expect(page.getByRole("link", { name: "Dashboard" })).toBeHidden();

  const month = page.getByRole("button", { name: "30 days" });
  await month.click();
  await expect(month).toHaveAttribute("aria-pressed", "true");
});

test("page words and photos can be changed, and stay changed", async ({ page }) => {
  // New words each time, because the local database keeps them between runs.
  const title = `A home of your own ${Date.now()}`;
  const text = `Choose a service ${Date.now()}.`;
  await page.goto("/admin/pages");
  const save = page.getByRole("button", { name: /^(Save \d|No changes)/ });
  await expect(save).toBeDisabled();

  const heading = page.getByLabel("Main heading", { exact: true });
  await heading.fill("");
  await page.getByLabel("Page", { exact: true }).selectOption({ label: "Services page" });
  await page.getByLabel("Text under the heading").fill(text);
  await expect(save).toHaveText("Save 2 changes");
  await save.click();
  // The empty one is on the other page, which opens again to show it.
  await expect(heading).toBeFocused();
  await expect(page.getByText("This can't be empty.")).toBeVisible();

  await heading.fill(title);
  await page.getByLabel("Large photo after the 3D room file").setInputFiles(await makePhoto(page, 2000, 1500));
  await expect(save).toHaveText("Save 3 changes");
  await save.click();
  await expect(page.getByText("Saved. The website shows it now.")).toBeVisible();

  await page.reload();
  await expect(heading).toHaveValue(title);
  await expect(page.getByRole("img", { name: "Chosen photo" }).first()).toHaveAttribute("src", /upload-/);
  await page.getByLabel("Page", { exact: true }).selectOption({ label: "Services page" });
  await expect(page.getByLabel("Text under the heading")).toHaveValue(text);
});

test("leaving with unsaved words asks first", async ({ page }) => {
  await page.goto("/admin/pages");
  await page.getByLabel("Main heading", { exact: true }).fill("Not saved");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: "Products" }).click();
  await expect(page.getByLabel("Main heading", { exact: true })).toHaveValue("Not saved");
});
