import { test, expect, type Page } from "@playwright/test";

const PAGES = [
  "/", "/portfolio/", "/portfolio/collections/wedding-stories/", "/portfolio/sample-wedding-story/",
  "/services/", "/services/wedding-photography/", "/services/baby-newborn-photography/", "/packages/",
  "/locations/", "/locations/coimbatore/", "/locations/bangalore/", "/about/", "/how-it-works/", "/faq/",
  "/journal/", "/contact/", "/book/", "/client-gallery/", "/policies/booking/", "/policies/privacy/", "/admin/",
];
const compact = (p: Page) => (p.viewportSize()?.width ?? 1440) < 1280; // burger below xl

test.describe("pages render, no errors, no horizontal overflow", () => {
  for (const path of PAGES) {
    test(path, async ({ page }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await page.waitForTimeout(600);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
      if (!path.startsWith("/admin")) await expect(page.locator("h1").first()).toBeVisible();
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 350) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(900);
      await page.screenshot({ path: `test-results/shots/${info.project.name}${path.replace(/\//g, "_")}.png`, fullPage: true });
    });
  }
});

test("no artist / shop terminology left", async ({ page }) => {
  for (const path of ["/", "/portfolio/", "/packages/", "/about/"]) {
    await page.goto(path);
    const text = (await page.locator("body").innerText()).toLowerCase();
    for (const w of ["noa lindqvist", "add to cart", "painting", "artwork", "shipping & returns", "art shop"]) expect(text, `${path} contains "${w}"`).not.toContain(w);
  }
});

test("navigation: all primary links + header actions", async ({ page }) => {
  await page.goto("/about/");
  for (const [label, url] of [["Portfolio", /\/portfolio\/$/], ["Services", /\/services\/$/], ["Packages", /\/packages\/$/], ["About", /\/about\/$/], ["Journal", /\/journal\/$/], ["Contact", /\/contact\/$/], ["Home", /\/$/]] as const) {
    if (compact(page)) {
      await page.getByTestId("menu-toggle").click();
      await page.locator("#mobile-menu").getByRole("link", { name: label, exact: true }).click();
    } else {
      await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: label, exact: true }).click();
    }
    await expect(page).toHaveURL(url);
  }
  await page.locator("header").getByRole("link", { name: /Book/ }).click();
  await expect(page).toHaveURL(/\/book\/$/);
});

test("sticky header stays visible after scrolling", async ({ page }) => {
  await page.goto("/services/");
  await page.mouse.wheel(0, 2500);
  await page.waitForTimeout(500);
  await expect(page.locator("body > header")).toBeInViewport();
});

test("mobile menu: opens, active page, escape closes", async ({ page }) => {
  test.skip(!compact(page), "burger only below 1280px");
  await page.goto("/packages/");
  await page.getByTestId("menu-toggle").click();
  const m = page.locator("#mobile-menu");
  await expect(m).toBeVisible();
  await expect(m.getByRole("link", { name: "Packages" })).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(m).toHaveCount(0);
});

test("home: hero CTAs, collections open their own pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every Moment Deserves to Be Remembered.");
  await expect(page.getByRole("link", { name: "Explore Portfolio" })).toHaveAttribute("href", "/portfolio/");
  await expect(page.getByTestId("collection-card")).toHaveCount(8);
  await page.getByTestId("collection-card").first().click();
  await expect(page).toHaveURL(/\/portfolio\/collections\/wedding-stories\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wedding Stories");
});

test("whatsapp links point at the BCP number with a message", async ({ page }) => {
  await page.goto("/");
  const href = await page.getByTestId("cta-whatsapp").getAttribute("href");
  expect(href).toMatch(/^https:\/\/wa\.me\/917094295334\?text=/);
  await page.goto("/contact/");
  expect(await page.getByTestId("contact-whatsapp").getAttribute("href")).toContain("wa.me/917094295334");
});

test("portfolio: filter by category updates grid and URL; project page + lightbox", async ({ page }) => {
  await page.goto("/portfolio/");
  const all = await page.getByTestId("project-card").count();
  expect(all).toBeGreaterThan(3);
  await page.getByRole("tab", { name: "Maternity" }).click();
  await expect(page.getByTestId("project-card")).toHaveCount(1);
  await expect(page).toHaveURL(/category=maternity/);
  await page.getByRole("tab", { name: "Tonsure" }).click();
  await expect(page.getByTestId("portfolio-empty")).toBeVisible();
  await page.goto("/portfolio/?category=maternity");
  await expect(page.getByTestId("project-card")).toHaveCount(1);
  await page.getByTestId("project-card").first().click();
  await expect(page).toHaveURL(/\/portfolio\/sample-maternity-session\/$/);
  await page.getByTestId("open-image").nth(1).click();
  const lb = page.getByTestId("lightbox");
  await expect(lb).toBeVisible();
  await expect(lb).toContainText("2 / 6");
  await page.keyboard.press("ArrowRight");
  await expect(lb).toContainText("3 / 6");
  await page.keyboard.press("Escape");
  await expect(lb).toHaveCount(0);
});

test("services: individual page has all sections", async ({ page }) => {
  await page.goto("/services/");
  await expect(page.getByTestId("service-card")).toHaveCount(10);
  await page.goto("/services/maternity-photography/");
  await expect(page.getByText("Why choose BCP")).toBeVisible();
  await expect(page.getByTestId("service-packages")).toBeVisible();
  await expect(page.getByTestId("faq-list")).toBeVisible();
  await expect(page.getByTestId("cta-whatsapp")).toBeVisible();
});

test("packages: tabs and honest empty state (no invented prices)", async ({ page }) => {
  await page.goto("/packages/");
  await expect(page.getByRole("tab", { name: "Wedding Packages" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("packages-empty")).toBeVisible();
  await page.getByRole("tab", { name: "Maternity Packages" }).click();
  await expect(page.getByTestId("packages-empty")).toContainText("Maternity Packages");
  expect(await page.locator("main").innerText()).not.toMatch(/₹\s?\d/);
});

test("enquiry form: validation, then honest failure without a backend", async ({ page }) => {
  await page.goto("/book/?type=maternity&location=Erode");
  await expect(page.locator("#eq-shoot_type")).toHaveValue("Maternity Photography");
  await expect(page.locator("#eq-event_location")).toHaveValue("Erode");
  await page.locator("#eq-event_location").fill("");
  await page.getByTestId("enquiry-submit").click();
  await expect(page.locator("main [role=alert]")).toHaveCount(4); // name, phone, date, location
  await page.locator("#eq-name").fill("Asha Rao");
  await page.locator("#eq-phone").fill("12345");
  await page.getByTestId("enquiry-submit").click();
  await expect(page.locator("#eq-phone-err")).toContainText("10-digit");
  await page.locator("#eq-phone").fill("98765 43210");
  const d = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  await page.locator("#eq-event_date").fill(d);
  await page.locator("#eq-event_location").fill("Erode");
  await page.getByTestId("enquiry-submit").click();
  // no Supabase in this environment → must NOT show a success message
  await expect(page.getByTestId("enquiry-error")).toContainText("WhatsApp");
  await expect(page.getByTestId("enquiry-success")).toHaveCount(0);
  expect(await page.getByTestId("enquiry-error").getByRole("link").getAttribute("href")).toContain("Asha%20Rao");
});

test("enquiry API rejects bad input server-side", async ({ request }) => {
  const r = await request.post("/api/enquiry/", { data: { name: "A", phone: "1" } });
  expect(r.status()).toBe(422);
  const j = await r.json();
  expect(Object.keys(j.fields)).toEqual(expect.arrayContaining(["name", "phone", "shoot_type", "event_date", "event_location"]));
  const hp = await request.post("/api/enquiry/", { data: { website: "spam" } });
  expect(hp.status()).toBe(400);
});

test("client gallery and admin show not-connected states (no fake data)", async ({ page }) => {
  await page.goto("/client-gallery/");
  await expect(page.getByTestId("gallery-unavailable")).toBeVisible();
  await page.goto("/admin/");
  await expect(page.getByTestId("admin-unavailable")).toBeVisible();
});

test("SEO: titles, descriptions, canonical, OG, JSON-LD, sitemap, robots", async ({ page, request }) => {
  await page.goto("/locations/coimbatore/");
  await expect(page).toHaveTitle(/Coimbatore/);
  expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();
  expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toContain("/locations/coimbatore/");
  expect(await page.locator('meta[property="og:site_name"]').getAttribute("content")).toBe("Balloon Connect Photography");
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.join(" ")).toContain("ProfessionalService");
  const sm = await (await request.get("/sitemap.xml")).text();
  for (const u of ["/services/wedding-photography/", "/locations/erode/", "/packages/"]) expect(sm).toContain(u);
  expect(sm).not.toContain("/portfolio/sample-");
  const rb = await (await request.get("/robots.txt")).text();
  expect(rb).toContain("Disallow: /admin/");
  await page.goto("/admin/");
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
});

test("old shop URLs redirect to the new pages", async ({ request }) => {
  for (const [from, to] of [["/cart/", "/book/"], ["/products/high-sun/", "/portfolio/"], ["/collections/small-hours/", "/portfolio/"], ["/account/", "/client-gallery/"]]) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect([301, 308], from).toContain(r.status());
    expect(r.headers()["location"]).toContain(to);
  }
});

test("all internal links resolve", async ({ page, request }) => {
  test.skip(page.viewportSize()!.width !== 1440, "run once");
  const seen = new Set<string>();
  for (const p of ["/", "/portfolio/", "/services/", "/contact/", "/about/"]) {
    await page.goto(p);
    for (const h of await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href")!))) seen.add(h.split("#")[0]);
  }
  for (const h of seen) {
    const r = await request.get(h);
    expect(r.status(), h).toBe(200);
  }
});
