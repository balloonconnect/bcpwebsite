import { test, expect, type Page } from "@playwright/test";

const pages = [
  "/", "/collections/", "/build-your-package/", "/collections/wedding/", "/collections/engagement-pre-wedding/", "/collections/maternity/",
  "/collections/baby-shower/", "/collections/newborn-baby/", "/collections/family-celebrations/", "/collections/albums-prints/",
  "/collections/films/", "/collections/glamour-model/", "/products/after-dinner/", "/products/the-blue-blouse/",
  "/about/", "/contact/", "/account/", "/cart/", "/press/", "/shipping-returns/", "/privacy/", "/terms/",
];
const compact = (p: Page) => (p.viewportSize()?.width ?? 1440) < 1024; // burger below 1024px

test.describe("every page renders without errors or horizontal overflow", () => {
  for (const path of pages) {
    test(path, async ({ page }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(path);
      await page.waitForTimeout(800);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
      await page.evaluate(async () => {
        document.documentElement.style.scrollBehavior = "auto";
        for (let y = 0; y < document.body.scrollHeight; y += 300) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(1400);
      await page.screenshot({ path: `test-results/shots/${info.project.name}${path.replace(/\//g, "_")}.png`, fullPage: true });
    });
  }
});

test("primary navigation", async ({ page }) => {
  await page.goto("/about/");
  for (const [label, url] of [["Work", /\/collections\/$/], ["About", /\/about\/$/], ["Home", /\/$/]] as const) {
    if (compact(page)) {
      await page.getByTestId("menu-toggle").click();
      await page.locator("#mobile-menu").getByRole("link", { name: label, exact: true }).click();
    } else {
      await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: label }).click();
    }
    await expect(page).toHaveURL(url);
  }
  if (compact(page)) {
    await page.getByTestId("menu-toggle").click();
    await page.locator("#mobile-menu").getByRole("link", { name: "Contact me" }).click();
  } else {
    await page.locator("header").getByRole("link", { name: "Contact me" }).click();
  }
  await expect(page).toHaveURL(/\/contact\/$/);
});

test("mobile menu opens, marks the active page and closes", async ({ page }) => {
  test.skip(!compact(page), "burger only below 1024px");
  await page.goto("/about/");
  await page.getByTestId("menu-toggle").click();
  const menu = page.locator("#mobile-menu");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
});

test("home photo wall pans on wheel; tiles are Instagram photos, not links", async ({ page }) => {
  await page.goto("/");
  const wall = page.getByTestId("artwall");
  await expect(page.getByTestId("wall-tile").first()).toBeAttached();
  const stage = wall.locator("> div").first();
  const before = await stage.evaluate((el) => el.style.transform);
  await page.mouse.move(300, 300);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(700);
  const after = await stage.evaluate((el) => el.style.transform);
  expect(after).not.toBe(before);
  await expect(page.getByTestId("announcement")).toBeVisible();
  await expect(page.getByTestId("artwall").locator("a")).toHaveCount(0); // background only — no hyperlinks
  const src = await page.getByTestId("wall-tile").first().locator("img").getAttribute("src");
  expect(src).toMatch(/^\/instagram\/bcp-ig-.+\.webp$/);
  await expect(page.getByTestId("home-tagline")).toContainText("Vignesh Kannan");
});

test("portfolio: hero, 9 categories, no artwork content, CTA", async ({ page }) => {
  await page.goto("/collections/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("OUR WORK");
  await expect(page.getByTestId("portfolio-hero")).toContainText("Stories captured. Memories preserved.");
  await expect(page.getByTestId("category-card")).toHaveCount(9);
  const body = await page.locator("main").innerText();
  expect(body).not.toMatch(/painting|€|sold|available from/i);
  await page.getByTestId("explore-collections").click();
  await expect(page.getByTestId("category-grid")).toBeInViewport();
  const cta = page.getByTestId("portfolio-cta");
  await expect(cta).toContainText("YOUR STORY DESERVES TO BE CAPTURED.");
  await expect(page.getByTestId("cta-whatsapp")).toHaveAttribute("href", /wa\.me\/917094295334/);
  await expect(page.getByTestId("cta-instagram")).toContainText("@balloon_connect_photography");
  await expect(page.getByTestId("cta-contact")).toHaveAttribute("href", "/contact/");
});

test("every category opens its own gallery and links back", async ({ page }) => {
  await page.goto("/collections/");
  const n = await page.getByTestId("category-card").count();
  for (let i = 0; i < n; i++) {
    await page.goto("/collections/");
    const card = page.getByTestId("category-card").nth(i);
    const title = (await card.locator("h2").innerText()).trim();
    await card.click();
    await expect(page.getByTestId("category-title")).toHaveText(title);
    await expect(page.getByTestId("next-collection")).toBeVisible();
  }
  await page.getByTestId("back-to-work").click();
  await expect(page).toHaveURL(/\/collections\/$/);
});

test("gallery: filters, lightbox open / next / prev / keys / close", async ({ page }) => {
  await page.goto("/collections/wedding/");
  const items = page.getByTestId("gallery-item");
  const total = await items.count();
  expect(total).toBeGreaterThan(10);
  await page.getByTestId("filter").filter({ hasText: "Wedding Reception" }).click();
  await expect(items).toHaveCount(2);
  await page.getByTestId("filter").filter({ hasText: /^All/ }).click();
  await expect(items).toHaveCount(total);
  await items.first().click();
  const box = page.getByTestId("lightbox");
  await expect(box).toBeVisible();
  await expect(page.getByTestId("lightbox-counter")).toContainText(`1 / ${total}`);
  await page.getByTestId("lightbox-next").click();
  await expect(page.getByTestId("lightbox-counter")).toContainText(`2 / ${total}`);
  await page.getByTestId("lightbox-prev").click();
  await expect(page.getByTestId("lightbox-counter")).toContainText(`1 / ${total}`);
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("lightbox-counter")).toContainText(`${total} / ${total}`);
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("lightbox-counter")).toContainText(`1 / ${total}`);
  const loaded = await page.getByTestId("lightbox-image").last().evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);
  expect(loaded).toBe(true);
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await items.nth(1).click();
  await page.getByTestId("lightbox-close").click();
  await expect(box).toHaveCount(0);
});

test("gallery: swipe changes photo on touch screens", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1440) >= 768, "phones only");
  await page.goto("/collections/wedding/");
  await page.getByTestId("gallery-item").first().click();
  const box = page.getByTestId("lightbox");
  await box.dispatchEvent("touchstart", { touches: [{ identifier: 0, clientX: 300, clientY: 400 }] });
  await box.dispatchEvent("touchend", { changedTouches: [{ identifier: 0, clientX: 80, clientY: 405 }] });
  await expect(page.getByTestId("lightbox-counter")).toContainText("2 /");
});

test("empty subcategories show labelled placeholder slots", async ({ page }) => {
  await page.goto("/collections/family-celebrations/");
  await expect(page.getByTestId("placeholder-slot").first()).toContainText("Photos coming soon");
});

test("films: separate collections, play overlay, embed without autoplay", async ({ page }) => {
  await page.goto("/collections/films/");
  for (const h of ["Wedding Cinematic Films", "Wedding Highlights", "Teaser Videos", "Event Films"])
    await expect(page.getByRole("heading", { name: h, level: 2 })).toBeVisible();
  await page.getByTestId("video-card").first().click();
  const frame = page.getByTestId("video-iframe");
  await expect(frame).toHaveAttribute("src", /instagram\.com\/reel\/[\w-]+\/embed\/$/);
  expect(await frame.getAttribute("allow")).not.toContain("autoplay");
  await page.getByTestId("video-close").click();
  await expect(page.getByTestId("video-player")).toHaveCount(0);
});

test("albums: shelves per product type", async ({ page }) => {
  await page.goto("/collections/albums-prints/");
  await expect(page.getByTestId("album-shelf")).toHaveCount(6);
  await expect(page.getByTestId("video-card").first()).toBeVisible();
});

test("cart: add originals, subtotal, drawer, remove, empty state, checkout not faked", async ({ page }) => {
  await page.goto("/products/the-blue-blouse/");
  await page.getByTestId("add-to-cart").click();
  const drawer = page.getByTestId("cart-drawer");
  await expect(drawer).toBeVisible();
  await expect(page.getByTestId("cart-subtotal")).toHaveText("€1,450");
  await drawer.getByRole("button", { name: "Close cart" }).click();
  await expect(drawer).toHaveCount(0);
  await page.goto("/products/high-sun/");
  await page.getByTestId("add-to-cart").click();
  await expect(page.getByTestId("cart-subtotal")).toHaveText("€2,650");
  await expect(page.getByTestId("cart-count")).toHaveText("2");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("add-to-cart")).toBeDisabled();
  await page.goto("/cart/");
  await expect(page.getByTestId("cart-page-line")).toHaveCount(2);
  await page.getByTestId("checkout").click();
  await expect(page.locator("main [role=status]")).toContainText("Checkout isn't connected");
  await page.getByRole("button", { name: /Remove/ }).first().click();
  await expect(page.getByTestId("cart-page-line")).toHaveCount(1);
  await page.getByRole("button", { name: /Remove/ }).first().click();
  await expect(page.getByTestId("cart-page-empty")).toBeVisible();
});

test("coming soon: notify form validates, no add to cart", async ({ page }) => {
  await page.goto("/products/after-dinner/");
  await expect(page.getByTestId("add-to-cart")).toHaveCount(0);
  const notify = page.getByTestId("notify");
  await notify.getByRole("button", { name: "Notify me" }).click();
  await expect(notify.getByRole("alert")).toBeVisible();
  await notify.getByLabel("Your email").fill("asha@example.com");
  await notify.getByRole("button", { name: "Notify me" }).click();
  await expect(notify.getByRole("status")).toContainText("on the list");
});

test("sold work: no purchase, enquiry path", async ({ page }) => {
  await page.goto("/products/pink-hour/");
  await expect(page.getByTestId("add-to-cart")).toHaveCount(0);
  await expect(page.getByTestId("notify")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ask about similar work" })).toBeVisible();
});

test("product gallery dots change the image", async ({ page }) => {
  await page.goto("/products/after-dinner/");
  await page.getByRole("tab", { name: /Image 3/ }).click();
  await expect(page.getByRole("tab", { name: /Image 3/ })).toHaveAttribute("aria-selected", "true", { timeout: 4000 });
});

test("contact form validates and confirms", async ({ page }) => {
  await page.goto("/contact/");
  await page.getByTestId("contact-submit").click();
  await expect(page.locator("main [role=alert]")).toHaveCount(4);
  const main = page.locator("main");
  await main.getByLabel("Name").fill("Asha Rao");
  await main.getByLabel("Email", { exact: true }).fill("asha@example.com");
  await main.getByLabel("Subject").selectOption("commission");
  await main.getByLabel("Message").fill("I'd love to talk about an original.");
  await page.getByTestId("contact-submit").click();
  await expect(page.getByTestId("contact-success")).toBeVisible();
});

test("account forms validate", async ({ page }) => {
  await page.goto("/account/");
  const main = page.locator("main");
  await main.getByRole("button", { name: "Sign in", exact: true }).last().click();
  await expect(page.locator("main [role=alert]")).toHaveCount(2);
  await main.getByRole("tab", { name: "Register" }).click();
  await main.getByLabel("First name").fill("Asha");
  await main.getByLabel("Email", { exact: true }).fill("asha@example.com");
  await main.getByLabel("Password", { exact: true }).fill("short");
  await main.getByRole("button", { name: "Create account" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("8 characters");
  await main.getByLabel("Password", { exact: true }).fill("longenough1");
  await main.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByTestId("account-notice")).toBeVisible();
});

test("footer cookie settings opens the consent dialog", async ({ page }) => {
  await page.goto("/about/");
  await page.locator("footer").getByRole("button", { name: "Cookie settings" }).click();
  await expect(page.getByTestId("cookie-banner")).toBeVisible();
  await page.getByTestId("cookie-banner").getByRole("button", { name: "Essential only" }).click();
  await expect(page.getByTestId("cookie-banner")).toHaveCount(0);
});

test("desktop hover: category cover zooms", async ({ page }) => {
  test.skip(compact(page), "hover only on desktop");
  await page.goto("/collections/");
  const card = page.getByTestId("category-card").first();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  await card.hover();
  await page.waitForTimeout(1400);
  const t = await card.locator("img").evaluate((el) => getComputedStyle(el).transform);
  expect(t).not.toBe("none");
});

test("phones: account & cart live in the burger menu, not the top bar", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1440) >= 768, "phones only");
  await page.goto("/products/the-blue-blouse/");
  await expect(page.getByTestId("cart-button")).toBeHidden();
  await expect(page.locator("header").getByRole("link", { name: "Account" })).toBeHidden();
  await page.getByTestId("add-to-cart").click();
  await page.getByRole("button", { name: "Close cart" }).click();
  await expect(page.getByTestId("menu-cart-badge")).toHaveText("1");
  await page.getByTestId("menu-toggle").click();
  await page.getByTestId("menu-cart").click();
  await expect(page.getByTestId("cart-drawer")).toBeVisible();
  await page.getByRole("button", { name: "Close cart" }).click();
  await page.getByTestId("menu-toggle").click();
  await page.getByTestId("menu-account").click();
  await expect(page).toHaveURL(/\/account\/$/);
});

test("burger keeps pulsing while the menu is closed", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1440) >= 1024, "burger only below lg");
  await page.goto("/about/");
  await expect(page.getByTestId("menu-hint")).toBeVisible();
  await page.getByTestId("menu-toggle").click();
  await expect(page.getByTestId("menu-hint")).toHaveCount(0);
  await page.getByTestId("menu-toggle").click();
  await expect(page.getByTestId("menu-hint")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("menu-hint")).toBeVisible();
});

test("collections: every image keeps its own aspect ratio (no cropping)", async ({ page }) => {
  await page.goto("/collections/");
  await expect(page.getByTestId("category-card").first()).toBeVisible();
  const boxes = await page.locator("[data-testid=category-cover] img, [data-testid=hero-strip] img").evaluateAll((els) =>
    (els as HTMLImageElement[])
      .filter((i) => i.complete && i.naturalWidth)
      .map((i) => ({ box: i.getBoundingClientRect().width / i.getBoundingClientRect().height, nat: i.naturalWidth / i.naturalHeight })),
  );
  expect(boxes.length).toBeGreaterThan(5);
  for (const b of boxes) expect(Math.abs(b.box - b.nat) / b.nat).toBeLessThan(0.03);
});
