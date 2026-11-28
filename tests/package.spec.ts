import { test, expect, type Page } from "@playwright/test";

const T = (b: number) => b + Math.round((b * 15) / 100);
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
  await card.getByTestId("ev-venue").fill("Grand Hall, Coimbatore");
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __opened: string[] }).__opened = [];
    window.open = ((u: string) => ((window as unknown as { __opened: string[] }).__opened.push(String(u)), null)) as typeof window.open;
  });
  await page.goto("/build-your-package/");
  await expect(page.getByTestId("package-hero")).toBeVisible();
});

test("11 cards: BCP poster packages with their prices, the rest on request; Grand has no complimentary section", async ({ page }) => {
  const cards = page.getByTestId("package-card");
  await expect(cards).toHaveCount(11);
  const expected: Record<number, string> = { 0: "₹33,000 only", 1: "₹45,000 only", 3: "₹85,000 only", 7: "₹7,499 only", 9: "₹5,499 only" };
  for (let i = 0; i < 11; i++) {
    await expect(cards.nth(i).getByTestId("package-price")).toHaveText(expected[i] ?? "Request a Custom Quote");
    await expect(cards.nth(i).getByTestId("package-customize")).toBeVisible();
  }
  await expect(cards.nth(0)).toContainText("Budget Wedding Package");
  await expect(cards.nth(1)).toContainText("Special Wedding Package");
  await expect(cards.nth(3)).toContainText("Grand Wedding Package");
  await expect(cards.nth(7)).toContainText("Baby Shower Package");
  await expect(cards.nth(9)).toContainText("Baby Shoot Package");
  // poster inclusions
  await cards.nth(0).getByTestId("package-details-btn").click();
  await expect(cards.nth(0).getByTestId("package-details")).toContainText("Function album – glossy | 30 sheets | 200 photos");
  await expect(cards.nth(0).getByTestId("package-details")).toContainText("Edited full wedding video + branded pendrive");
  await cards.nth(9).getByTestId("package-details-btn").click();
  await expect(cards.nth(9).getByTestId("package-details")).toContainText("12×18 big album | 20 sheets – ₹6,999");
  await expect(cards.nth(9).getByTestId("package-details")).toContainText("12×18 small album | 20 sheets – ₹5,499");
  // Grand: complimentary section removed, exclusive choice kept
  await cards.nth(3).getByTestId("package-details-btn").click();
  const grand = cards.nth(3).getByTestId("package-details");
  await expect(grand).toContainText("Exclusive choice");
  await expect(grand).toContainText("3 camera setup");
  await expect(grand).not.toContainText(/complimentary|honeymoon|wonderla|amusement|invitation poster/i);
  // unpriced package still says quote
  await cards.nth(2).getByTestId("package-details-btn").click();
  await expect(cards.nth(2).getByTestId("package-details")).toContainText("confirmed in your quote");
  await cards.nth(3).getByTestId("package-customize").click();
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
  await expect.poll(() => live(page)).toBe(T(9000));
  // individual prices are never shown on the services step
  await expect(page.getByTestId("step-panel-3")).not.toContainText(/₹\s?[\d,]+/);
  await e0("ph-candid-half").click();
  await expect.poll(() => live(page)).toBe(T(15000));
  await page.getByTestId("ev1-ph-traditional-half").click();
  await expect.poll(() => live(page)).toBe(T(19500));
  // quantity stepper
  await page.getByTestId("service-event").first().getByTestId("qty-inc").first().click();
  await expect.poll(() => live(page)).toBe(T(28500));
  await page.getByTestId("service-event").first().getByTestId("qty-dec").first().click();
  await expect.poll(() => live(page)).toBe(T(19500));
  await page.getByTestId("step-next").click();

  // step 4 albums: 12×18 40 sheets + 5 extra sheets
  await page.getByTestId("x-alb-12x18-40").click();
  await page.getByTestId("x-alb-12x18-extra").click();
  const extraRow = page.getByTestId("x-alb-12x18-extra").locator("xpath=..");
  for (let i = 0; i < 4; i++) await extraRow.getByTestId("qty-inc").click();
  await expect.poll(() => live(page)).toBe(T(19500 + 5000 + 5 * 450));
  await page.getByTestId("step-next").click();
  // step 5 frames
  await page.getByTestId("x-calendar").click();
  await page.getByTestId("x-outdoor").click();
  await expect.poll(() => live(page)).toBe(T(19500 + 5000 + 2250 + 500 + 5000));
  await page.getByTestId("step-next").click();
  // step 6 digital: quote only
  await page.getByTestId("x-dg-highlight").click();
  await expect(page.getByTestId("step-panel-6")).toContainText("Request a Quote");
  await expect.poll(() => live(page)).toBe(T(32250));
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
  await expect(page.getByTestId("c-email")).toHaveCount(0); // short form: no email / contact-method fields
  await page.getByTestId("step-next").click();

  // step 8 summary
  const sum = page.getByTestId("summary");
  await expect(sum).toBeVisible();
  await expect(sum.getByTestId("summary-total").locator("[data-value]")).toHaveAttribute("data-value", String(T(32250)));
  await expect(sum).not.toContainText(/Subtotal/);
  await expect(sum.getByTestId("summary-items")).not.toContainText(/₹\s?[\d,]+/);
  await expect(sum.getByTestId("quote-lines")).toContainText("Highlight Video");
  await expect(sum.getByTestId("schedule")).toContainText("15%");
  const amounts = await sum.getByTestId("schedule").locator("[data-value]").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-value"))));
  expect(amounts).toEqual([5563, 20398, 11127]);
  expect(amounts.reduce((a, b) => a + b, 0)).toBe(T(32250));
  await expect(sum.getByTestId("summary-line")).toHaveCount(7);
  // remove an item → totals update
  await sum.getByRole("button", { name: /Remove Calendar/ }).click();
  await expect(sum.getByTestId("summary-total").locator("[data-value]")).toHaveAttribute("data-value", String(T(31750)));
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
  expect(text).toContain("- 12×18 Album – 40 Sheets");
  expect(text).not.toMatch(/@ ₹|Subtotal|Discount/);
  expect(text).toContain(`Estimated Total: ₹${T(31750).toLocaleString("en-IN")}`);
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
  await expect(page.getByTestId("summary-total").locator("[data-value]")).toHaveAttribute("data-value", String(T(31750)));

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
  const recTotal = async () => Number(await rec.getByTestId("rec-total").locator("[data-value]").getAttribute("data-value"));
  const start = await recTotal();
  expect(start).toBeLessThanOrEqual(35000); // budget includes the 15%
  await expect(rec.getByTestId("rec-diff")).toContainText("under");
  await expect(rec.getByTestId("rec-item").first()).toContainText("half day");
  // no individual prices in the recommendation
  await expect(rec.getByTestId("rec-lines")).not.toContainText(/₹\s?[\d,]+/);
  await expect(rec.getByTestId("rec-item").first()).not.toContainText(/₹\s?[\d,]+/);

  // remove a recommendation → total drops; add back
  await rec.getByTestId("rec-remove").first().click();
  await expect.poll(recTotal).toBeLessThan(start);
  await rec.getByTestId("rec-restore").click();
  await expect.poll(recTotal).toBe(start);
  // replace half → full (same service, no duplicates) → more expensive, and flagged against the budget when it no longer fits
  await rec.getByTestId("rec-replace").first().selectOption({ label: "Traditional Photography – Full Day" });
  await expect.poll(recTotal).toBeGreaterThan(start);
  await rec.getByTestId("rec-replace").first().selectOption({ label: "Traditional Photography – Half Day" });
  await expect.poll(recTotal).toBe(start);
  // an upgrade over budget needs explicit permission
  const up = rec.getByTestId("rec-upgrade").filter({ hasText: "Above your budget" }).first();
  if (await up.count()) {
    await up.getByTestId("upgrade-add").click();
    await expect(up.getByTestId("upgrade-confirm")).toBeVisible();
    await expect.poll(recTotal).toBe(start);
  }

  // hand over to builder → events/services carried over
  await rec.getByTestId("rec-open-builder").click();
  await expect(page.getByTestId("step-panel-2")).toBeVisible();
  await expect(page.getByTestId("event-card")).toHaveCount(3);
  await expect.poll(() => live(page)).toBe(start);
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
  await expect.poll(() => live(page)).toBe(T(21000));
  if (isDesktop(page)) {
    await expect(page.getByTestId("live-panel")).toBeVisible();
    await expect(page.getByTestId("live-bar")).toBeHidden();
    await expect(page.getByTestId("live-advance").locator("[data-value]")).toHaveAttribute("data-value", "3623");
    await expect(page.getByTestId("live-event").locator("[data-value]")).toHaveAttribute("data-value", "13283");
    await expect(page.getByTestId("live-final").locator("[data-value]")).toHaveAttribute("data-value", "7244");
  } else {
    await expect(page.getByTestId("live-bar")).toBeVisible();
    await expect(page.getByTestId("live-panel")).toBeHidden();
    await page.getByTestId("bar-toggle").click();
    await expect(page.getByTestId("bar-advance").locator("[data-value]")).toHaveAttribute("data-value", "3623");
    await expect(page.getByTestId("bar-count")).toHaveText("2");
  }
});
