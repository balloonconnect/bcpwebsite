import { test, expect, type Page } from "@playwright/test";

const isDesktop = (p: Page) => (p.viewportSize()?.width ?? 1440) >= 1024;
const inDays = (n: number) => {
  const d = new Date(Date.now() + n * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const liveTotal = (p: Page) => (isDesktop(p) ? p.getByTestId("live-total") : p.getByTestId("bar-total-main"));

async function money(p: Page, id: "live" | "bar") {
  const loc = id === "live" ? p.getByTestId("live-total") : p.getByTestId("bar-total-main");
  const el = (await loc.getAttribute("data-value")) !== null ? loc : loc.locator("[data-value]");
  return Number(await el.getAttribute("data-value"));
}
const live = (p: Page) => money(p, isDesktop(p) ? "live" : "bar");

async function fillEvent(p: Page, i: number, date: string, start: string, end: string) {
  const card = p.getByTestId("event-card").nth(i);
  await card.getByTestId("ev-date").fill(date);
  await card.getByTestId("ev-start").fill(start);
  await card.getByTestId("ev-end").fill(end);
  await card.getByTestId("ev-venue").fill("Grand Hall");
  await card.getByTestId("ev-location").fill("Coimbatore");
  await card.getByText("Indoor", { exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __opened: string[] }).__opened = [];
    window.open = ((u: string) => ((window as unknown as { __opened: string[] }).__opened.push(String(u)), null)) as typeof window.open;
  });
  await page.goto("/build-your-package/");
  await expect(page.getByTestId("package-hero")).toBeVisible();
});

test("11 package cards, no invented prices, details and customize", async ({ page }) => {
  const cards = page.getByTestId("package-card");
  await expect(cards).toHaveCount(11);
  for (let i = 0; i < 11; i++) {
    await expect(cards.nth(i).getByTestId("package-price")).toHaveText("Request a Custom Quote");
    await expect(cards.nth(i).getByTestId("package-customize")).toBeVisible();
  }
  await cards.first().getByTestId("package-details-btn").click();
  await expect(cards.first().getByTestId("package-details")).toContainText("Confirmed in your quote");
  await expect(cards.first().getByTestId("package-details")).toContainText("Add-on options");
  await cards.nth(3).getByTestId("package-customize").click(); // Wedding Grand Celebration
  await expect(page.getByTestId("step-panel-2")).toBeVisible();
  await expect(page.getByTestId("event-card")).toHaveCount(3);
});

test("builder: validation, multi-event, services, conflicts, albums, totals, payment split", async ({ page }) => {
  await page.getByTestId("hero-build").click();
  await page.getByTestId("step-next").click();
  await expect(page.getByTestId("step-message")).toContainText("at least one event");
  await page.getByTestId("event-wedding").click();
  await page.getByTestId("event-reception").click();
  await page.getByTestId("step-next").click();

  // step 2: required fields + time order
  await page.getByTestId("step-next").click();
  await expect(page.getByTestId("field-error").first()).toBeVisible();
  const card0 = page.getByTestId("event-card").first();
  await fillEvent(page, 0, inDays(40), "06:00", "11:00");
  await card0.getByTestId("ev-end").fill("05:00");
  await page.getByTestId("step-next").click();
  await expect(card0.getByTestId("field-error")).toContainText("after the start time");
  await card0.getByTestId("ev-end").fill("11:00");
  await fillEvent(page, 1, inDays(40), "18:00", "22:00");
  await page.getByTestId("step-next").click();

  // step 3: services per event; half/full replace each other
  await expect(page.getByTestId("step-panel-3")).toBeVisible();
  const e0 = (id: string) => page.getByTestId(`ev0-${id}`);
  await e0("ph-traditional-half").click();
  await e0("ph-traditional-full").click();
  await expect(e0("ph-traditional-half").locator("input")).not.toBeChecked();
  await expect(e0("ph-traditional-full").locator("input")).toBeChecked();
  await expect.poll(() => live(page)).toBe(9000);
  await e0("ph-candid-half").click();
  await expect.poll(() => live(page)).toBe(15000);
  await page.getByTestId("ev1-ph-traditional-half").click();
  await expect.poll(() => live(page)).toBe(19500);
  // quantity stepper
  await page.getByTestId("service-event").first().getByTestId("qty-inc").first().click();
  await expect.poll(() => live(page)).toBe(28500);
  await page.getByTestId("service-event").first().getByTestId("qty-dec").first().click();
  await expect.poll(() => live(page)).toBe(19500);
  await page.getByTestId("step-next").click();

  // step 4 albums: 12×18 40 sheets + 5 extra sheets
  await page.getByTestId("x-alb-12x18-40").click();
  await page.getByTestId("x-alb-12x18-extra").click();
  const extraRow = page.getByTestId("x-alb-12x18-extra").locator("xpath=..");
  for (let i = 0; i < 4; i++) await extraRow.getByTestId("qty-inc").click();
  await expect.poll(() => live(page)).toBe(19500 + 5000 + 5 * 450);
  await page.getByTestId("step-next").click();
  // step 5 frames
  await page.getByTestId("x-calendar").click();
  await page.getByTestId("x-outdoor").click();
  await expect.poll(() => live(page)).toBe(19500 + 5000 + 2250 + 500 + 5000);
  await page.getByTestId("step-next").click();
  // step 6 digital: quote only
  await page.getByTestId("x-dg-highlight").click();
  await expect(page.getByTestId("step-panel-6")).toContainText("Request a Quote");
  await expect.poll(() => live(page)).toBe(32250);
  await page.getByTestId("step-next").click();
  // step 7 validation
  await page.getByTestId("step-next").click();
  await expect(page.getByTestId("field-error")).toHaveCount(3);
  await page.getByTestId("c-name").fill("Asha Kumar");
  await page.getByTestId("c-whatsapp").fill("12345");
  await page.getByTestId("c-city").fill("Coimbatore");
  await page.getByTestId("step-next").click();
  await expect(page.getByTestId("field-error")).toContainText("valid 10-digit");
  await page.getByTestId("c-whatsapp").fill("+91 98765 43210");
  await page.getByTestId("c-email").fill("not-an-email");
  await page.getByTestId("step-next").click();
  await expect(page.getByTestId("field-error")).toContainText("valid email");
  await page.getByTestId("c-email").fill("asha@example.com");
  await page.getByTestId("step-next").click();

  // step 8 summary
  const sum = page.getByTestId("summary");
  await expect(sum).toBeVisible();
  await expect(sum.getByTestId("summary-total").locator("[data-value]")).toHaveAttribute("data-value", "32250");
  await expect(sum.getByTestId("quote-lines")).toContainText("Highlight Video");
  await expect(sum.getByTestId("schedule")).toContainText("15%");
  const amounts = await sum.getByTestId("schedule").locator("[data-value]").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-value"))));
  expect(amounts).toEqual([4838, 17738, 9674]);
  expect(amounts.reduce((a, b) => a + b, 0)).toBe(32250);
  await expect(sum.getByTestId("summary-line")).toHaveCount(7);
  // remove an item → totals update
  await sum.getByRole("button", { name: /Remove Calendar/ }).click();
  await expect(sum.getByTestId("summary-total").locator("[data-value]")).toHaveAttribute("data-value", "31750");
  await expect(sum.getByTestId("ready-panel")).toContainText("Your Photography Package Is Ready!");

  // WhatsApp (opens only on click, properly encoded)
  expect(await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened)).toEqual([]);
  await sum.getByTestId("send-whatsapp").click();
  const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(opened).toHaveLength(1);
  expect(opened[0].startsWith("https://wa.me/917094295334?text=")).toBe(true);
  const text = decodeURIComponent(opened[0].split("text=")[1]);
  expect(text).toContain("Name: Asha Kumar");
  expect(text).toContain("Event 1: Wedding");
  expect(text).toContain("Event 2: Reception");
  expect(text).toContain("12×18 Album – 40 Sheets × 1 @ ₹5,000 = ₹5,000");
  expect(text).toContain("Estimated Total: ₹31,750");
  expect(text).toContain("15% at booking");
  await expect(sum.getByTestId("action-status")).toContainText("not confirmed until then");

  // copy + txt download
  await sum.getByTestId("copy-summary").click();
  await expect(sum.getByTestId("action-status")).toContainText("copied");
  const [dl] = await Promise.all([page.waitForEvent("download"), sum.getByTestId("download-summary").click()]);
  expect(dl.suggestedFilename()).toBe("BCP-Package-Summary.txt");

  // persistence across reload
  await page.reload();
  await page.getByTestId("tab-summary").click();
  await expect(page.getByTestId("summary-total").locator("[data-value]")).toHaveAttribute("data-value", "31750");

  // clear
  await page.getByTestId("clear-package").click();
  await page.getByTestId("confirm-clear").click();
  await expect(page.getByTestId("summary-empty")).toBeVisible();
});

test("PDF quotation downloads a real PDF", async ({ page }) => {
  await page.getByTestId("hero-build").click();
  await page.getByTestId("event-wedding").click();
  await page.getByTestId("step-next").click();
  await fillEvent(page, 0, inDays(30), "09:00", "13:00");
  await page.getByTestId("step-next").click();
  await page.getByTestId("ev0-ph-candid-half").click();
  await page.getByTestId("tab-summary").click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("download-pdf").click()]);
  expect(dl.suggestedFilename()).toBe("BCP-Package-Quotation.pdf");
  const path = await dl.path();
  const fs = await import("fs");
  const buf = fs.readFileSync(path!);
  expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(buf.length).toBeGreaterThan(2000);
});

test("WhatsApp is blocked until details are valid", async ({ page }) => {
  await page.getByTestId("hero-build").click();
  await page.getByTestId("event-wedding").click();
  await page.getByTestId("step-next").click();
  await fillEvent(page, 0, inDays(30), "09:00", "13:00");
  await page.getByTestId("step-next").click();
  await page.getByTestId("ev0-ph-candid-half").click();
  await page.getByTestId("tab-summary").click();
  await page.getByTestId("send-whatsapp").click();
  await expect(page.getByTestId("summary-errors")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened)).toEqual([]);
});

test("assistant: understands the example, stays in budget, editable, hands over to the builder", async ({ page }) => {
  await page.getByTestId("hero-ai").click();
  await expect(page.getByTestId("assistant-mode")).toContainText("Rule-based");
  await expect(page.getByTestId("chat-bot").last()).toContainText("What event");
  const future = new Date(Date.now() + 40 * 864e5);
  const fmt = (d: Date) => `${d.getDate()} ${d.toLocaleString("en-US", { month: "long" })}`;
  const d1 = fmt(future), d2 = fmt(new Date(future.getTime() + 2 * 864e5));
  await page.getByTestId("chat-input").fill(`I have engagement on ${d1} from 6 PM to 9 PM, wedding on ${d2} from 6 AM to 11 AM and reception on ${d2} from 6 PM to 10 PM. My budget is ₹35,000. I need traditional and candid photography with an album.`);
  await page.getByTestId("chat-send").click();
  // remaining questions: venue, medium, add-ons, notes
  await expect(page.getByTestId("chat-bot").last()).toContainText("venue");
  await page.getByTestId("chat-input").fill("Grand Hall, Coimbatore");
  await page.getByTestId("chat-send").click();
  await expect(page.getByTestId("chat-bot").last()).toContainText("add-ons");
  await page.getByTestId("quick-reply").filter({ hasText: "No add-ons" }).click();
  await page.getByTestId("quick-reply").filter({ hasText: "No, that's all" }).click();

  const rec = page.getByTestId("recommendation");
  await expect(rec).toBeVisible();
  await expect(rec.getByTestId("rec-event")).toHaveCount(3);
  await expect(rec.getByTestId("rec-total").locator("[data-value]")).toHaveAttribute("data-value", "34500");
  await expect(rec.getByTestId("rec-diff")).toContainText("₹500 under");
  await expect(rec.getByTestId("rec-item").first()).toContainText("half day");
  await expect(rec.getByTestId("rec-essentials")).toHaveText("₹13,500");

  // remove a recommendation → total drops; add back
  await rec.getByTestId("rec-remove").first().click();
  await expect(rec.getByTestId("rec-total").locator("[data-value]")).toHaveAttribute("data-value", "30000");
  await rec.getByTestId("rec-restore").click();
  await expect(rec.getByTestId("rec-total").locator("[data-value]")).toHaveAttribute("data-value", "34500");
  // replace half → full for the first item (same service, no duplicates)
  await rec.getByTestId("rec-replace").first().selectOption({ label: "Traditional Photography – Full Day — ₹9,000" });
  await expect(rec.getByTestId("rec-total").locator("[data-value]")).toHaveAttribute("data-value", "39000");
  await expect(rec.getByTestId("rec-diff")).toContainText("over your");
  await rec.getByTestId("rec-replace").first().selectOption({ label: "Traditional Photography – Half Day — ₹4,500" });
  // an upgrade over budget needs explicit permission
  const up = rec.getByTestId("rec-upgrade").filter({ hasText: "above your budget" }).first();
  await up.getByTestId("upgrade-add").click();
  await expect(up.getByTestId("upgrade-confirm")).toBeVisible();
  await expect(rec.getByTestId("rec-total").locator("[data-value]")).toHaveAttribute("data-value", "34500");

  // hand over to builder → events/services carried over
  await rec.getByTestId("rec-open-builder").click();
  await expect(page.getByTestId("step-panel-2")).toBeVisible();
  await expect(page.getByTestId("event-card")).toHaveCount(3);
  await expect.poll(() => live(page)).toBe(34500);
});

test("assistant: tight budget → smaller package, never silently over budget", async ({ page }) => {
  await page.getByTestId("hero-ai").click();
  const future = new Date(Date.now() + 40 * 864e5);
  const d = `${future.getDate()} ${future.toLocaleString("en-US", { month: "long" })}`;
  await page.getByTestId("chat-input").fill(`Wedding on ${d} 6 AM to 2 PM at Grand Hall. Budget ₹12,000. Traditional and candid photography with a 12x18 album.`);
  await page.getByTestId("chat-send").click();
  await expect(page.getByTestId("chat-bot").last()).toContainText("venue");
  await page.getByTestId("chat-input").fill("Grand Hall, Coimbatore");
  await page.getByTestId("chat-send").click();
  await page.getByTestId("quick-reply").filter({ hasText: "No add-ons" }).click();
  await page.getByTestId("quick-reply").filter({ hasText: "No, that's all" }).click();
  const rec = page.getByTestId("recommendation");
  await expect(rec).toBeVisible();
  const t = Number(await rec.getByTestId("rec-total").locator("[data-value]").getAttribute("data-value"));
  expect(t).toBeLessThanOrEqual(12000);
  await expect(rec.getByTestId("rec-notes")).toContainText("budget");
});

test("compare: pick packages, compare table, my package vs assistant", async ({ page }) => {
  const cards = page.getByTestId("package-card");
  await cards.nth(0).getByTestId("package-compare").check();
  await cards.nth(1).getByTestId("package-compare").check();
  await cards.nth(2).getByTestId("package-compare").check();
  await expect(cards.nth(3).getByTestId("package-compare")).toBeDisabled();
  await page.getByTestId("tab-compare").click();
  const t = page.getByTestId("compare-table");
  await expect(t.locator("thead th")).toHaveCount(4);
  await expect(t).toContainText("Request a Custom Quote");
  await expect(page.getByTestId("compare-mine")).toBeVisible();
});

test("keyboard: tabs move with arrow keys; checkbox rows toggle with space", async ({ page }) => {
  await page.getByTestId("tab-packages").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("tab-builder")).toHaveAttribute("aria-selected", "true");
  await page.getByTestId("event-wedding").locator("input").focus();
  await page.keyboard.press("Space");
  await expect(page.getByTestId("event-wedding").locator("input")).toBeChecked();
});

test("mobile bottom bar / desktop panel show live totals and the 15/55/30 split", async ({ page }) => {
  await page.getByTestId("hero-build").click();
  await page.getByTestId("event-wedding").click();
  await page.getByTestId("step-next").click();
  await fillEvent(page, 0, inDays(30), "09:00", "13:00");
  await page.getByTestId("step-next").click();
  await page.getByTestId("ev0-ph-candid-full").click();
  await page.getByTestId("ev0-vd-traditional-full").click();
  await expect.poll(() => live(page)).toBe(21000);
  if (isDesktop(page)) {
    await expect(page.getByTestId("live-panel")).toBeVisible();
    await expect(page.getByTestId("live-bar")).toBeHidden();
    await expect(page.getByTestId("live-advance").locator("[data-value]")).toHaveAttribute("data-value", "3150");
    await expect(page.getByTestId("live-event").locator("[data-value]")).toHaveAttribute("data-value", "11550");
    await expect(page.getByTestId("live-final").locator("[data-value]")).toHaveAttribute("data-value", "6300");
  } else {
    await expect(page.getByTestId("live-bar")).toBeVisible();
    await expect(page.getByTestId("live-panel")).toBeHidden();
    await page.getByTestId("bar-toggle").click();
    await expect(page.getByTestId("bar-advance").locator("[data-value]")).toHaveAttribute("data-value", "3150");
    await expect(page.getByTestId("bar-count")).toHaveText("2");
  }
});
