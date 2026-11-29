import { test, expect, type Page } from "@playwright/test";

type O = Record<string, unknown>;
const mk = (o: O = {}): O => ({
  reference: "BCP-2026-0148", customerName: "Priya Raman", phone: "9999999999", email: "", eventType: "Baby Shoot", eventDate: "15 Mar 2026", eventDateRaw: "2026-03-15",
  total: 12000, paid: 5000, balance: 7000, status: "NOT_SUBMITTED", stage: "", utr: "", submittedAt: "", claimedAmount: 0, history: [], reviewNote: "", driveUrl: "", hasProof: false, duplicateUtrRefs: [], ledger: [], ...o,
});

async function setup(page: Page, orders: O[]) {
  const calls: O[] = [];
  const list = [...orders];
  await page.addInitScript(() => sessionStorage.setItem("bcp-admin-idtoken", "GOOD"));
  await page.route("https://accounts.google.com/**", (r) => r.abort());
  await page.route("https://script.google.com/**", async (route) => {
    const b = JSON.parse(route.request().postData() || "{}");
    calls.push(b);
    const reply = (j: unknown) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(j) });
    if (b.action === "admin.orders") return reply({ ok: true, data: { admin: "owner@example.com", nextRef: "BCP-NOV26-001", stages: ["Booked", "Shoot done", "Copy files", "Culling", "Editing", "Instagram prep", "Album design", "Customer review", "Delivered"], orders: list } });
    if (b.action === "admin.setStage" && b.stage === "Delivered") return reply({ ok: false, error: "delivery_blocked", message: "Cannot mark as Delivered yet: payment is not cleared." });
    if (b.action === "admin.setStage") return reply({ ok: true, data: { stage: b.stage } });
    if (b.action === "admin.saveOrder") {
      if (String(b.phone).replace(/\D/g, "").length !== 10) return reply({ ok: false, error: "invalid_phone", message: "Enter the 10-digit mobile number." });
      const o = mk({ reference: b.reference || "BCP-2026-0201", customerName: b.customerName, phone: b.phone, eventType: b.eventType, packageName: b.packageName, packageDetails: String(b.packageDetails || "").split("\n").filter(Boolean), packageTotal: Number(b.packageTotal), items: (b.items || []).map((i: O) => ({ name: i.name, qty: Number(i.qty), price: Number(i.price), amount: Number(i.qty) * Number(i.price) })), total: Number(b.packageTotal) + (b.items || []).reduce((n: number, i: O) => n + Number(i.qty) * Number(i.price), 0), paid: Number(b.paid), balance: Number(b.packageTotal) + (b.items || []).reduce((n: number, i: O) => n + Number(i.qty) * Number(i.price), 0) - Number(b.paid), stage: b.stage });
      return reply({ ok: true, data: { order: o } });
    }
    if (b.action === "admin.saveDetails") {
      const extras = (b.items || []).reduce((n: number, i: O) => n + Number(i.qty) * Number(i.price), 0);
      const dsc = b.discount && Number(b.discount.value) > 0 ? (b.discount.type === "percent" ? Math.round(Number(b.packageTotal) * Number(b.discount.value)) / 100 : Number(b.discount.value)) : 0;
      const total = Number(b.packageTotal) - dsc + extras;
      return reply({ ok: true, data: { order: mk({ discount: { label: b.discount?.label || "", type: b.discount?.type, value: Number(b.discount?.value || 0), amount: dsc }, packageName: b.packageName, packageDetails: String(b.packageDetails || "").split("\n").filter(Boolean), packageTotal: Number(b.packageTotal), items: (b.items || []).map((i: O) => ({ name: i.name, qty: Number(i.qty), price: Number(i.price), amount: Number(i.qty) * Number(i.price) })), customerNote: b.customerNote, deliveryPlan: b.deliveryPlan, total, balance: total - 5000, milestones: [{ key: "photos", label: "Photo delivery", pct: 50, due: "", amount: 1, paid: 0, status: "due", delivers: (b.deliveryPlan || {}).photos }] }) } });
    }
    if (b.action === "admin.decide") return reply({ ok: true, data: { order: mk({ status: "PARTIALLY_PAID", paid: 7000, balance: 5000 }) } });
    return reply({ ok: false, error: "unknown_action", message: "Unknown request." });
  });
  return calls;
}

test("admin lists all orders, filters and searches", async ({ page }) => {
  await setup(page, [mk(), mk({ reference: "BCP-2026-0149", customerName: "Arun Kumar", status: "PENDING", claimedAmount: 7000, utr: "12345" })]);
  await page.goto("/admin/");
  await expect(page.getByTestId("admin-row")).toHaveCount(2);
  await page.getByRole("button", { name: /^Needs review \d/ }).click();
  await expect(page.getByTestId("admin-row")).toHaveCount(1);
  await page.getByRole("button", { name: /^All/ }).click();
  await page.getByLabel("Search orders").fill("priya");
  await expect(page.getByTestId("admin-row")).toHaveCount(1);
});

test("admin sees sign-in when there is no session", async ({ page }) => {
  await page.route("https://accounts.google.com/**", (r) => r.abort());
  await page.goto("/admin/");
  await expect(page.getByTestId("admin-signin")).toBeVisible();
});

test("admin can set the progress stage", async ({ page }) => {
  const calls = await setup(page, [mk()]);
  await page.goto("/admin/");
  await page.getByTestId("admin-row").click();
  await page.getByTestId("admin-stage").selectOption("Album design");
  await expect(page.getByText("Progress updated.")).toBeVisible();
  expect(calls.find((c) => c.action === "admin.setStage")).toMatchObject({ ref: "BCP-2026-0148", stage: "Album design" });
});

test("admin can create an order and validation errors show", async ({ page }) => {
  const calls = await setup(page, [mk()]);
  await page.goto("/admin/");
  await page.getByTestId("admin-new").click();
  await page.getByLabel("Customer name").fill("Test Customer");
  await page.getByLabel("Mobile number").fill("123");
  await page.getByLabel("Event type").fill("Wedding");
  await page.getByLabel("Event date").fill("2026-12-20");
  await page.getByLabel("Package price (₹)").fill("50000");
  await page.getByTestId("admin-save").click();
  await expect(page.getByTestId("admin-form-error")).toContainText("10-digit");
  await page.getByLabel("Mobile number").fill("9876543210");
  await page.getByTestId("admin-save").click();
  await expect(page.getByTestId("admin-detail")).toContainText("Test Customer");
  expect(calls.filter((c) => c.action === "admin.saveOrder").length).toBe(2);
});

test("admin reviews a pending payment: needs the verified tick, then approves", async ({ page }) => {
  const calls = await setup(page, [mk({ status: "PENDING", claimedAmount: 2000, utr: "12345", hasProof: true })]);
  await page.goto("/admin/");
  await page.getByTestId("admin-row").click();
  await expect(page.getByTestId("admin-review")).toBeVisible();
  await page.getByTestId("admin-verified").check();
  await page.getByTestId("admin-approve").click();
  await expect(page.getByTestId("admin-detail")).toContainText("Part paid");
  expect(calls.find((c) => c.action === "admin.decide")).toMatchObject({ decision: "approve", verified: true, verifiedAmount: 2000 });
});

test("admin page is usable on small screens without overflow", async ({ page }) => {
  await setup(page, [mk()]);
  await page.goto("/admin/");
  await page.getByTestId("admin-row").click();
  await expect(page.getByTestId("admin-detail")).toBeVisible();
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});

test("Delivered is blocked with the reasons shown", async ({ page }) => {
  await setup(page, [mk({ deliveryBlockers: ["payment is not cleared (₹7,000 balance)", "the customer has not approved the album"] })]);
  await page.goto("/admin/");
  await page.getByTestId("admin-row").click();
  await expect(page.getByTestId("admin-blockers")).toContainText("the customer has not approved the album");
  await page.getByTestId("admin-stage").selectOption("Delivered");
  await expect(page.getByText("Cannot mark as Delivered yet: payment is not cleared.")).toBeVisible();
});

test("new order shows the auto-generated reference hint", async ({ page }) => {
  await setup(page, [mk()]);
  await page.goto("/admin/");
  await page.getByTestId("admin-new").click();
  await expect(page.getByTestId("admin-ref-hint")).toContainText("BCP-NOV26-001");
  await expect(page.getByLabel("Booking reference")).toHaveAttribute("placeholder", "Auto: BCP-NOV26-001");
});

test("admin adds extra items, sees the total, and gets quotation / invoice / WhatsApp actions", async ({ page }) => {
  const calls = await setup(page, [mk()]);
  await page.goto("/admin/");
  await page.getByTestId("admin-new").click();
  await page.getByLabel("Customer name").fill("Test Customer");
  await page.getByLabel("Mobile number").fill("9876543210");
  await page.getByLabel("Event type").fill("Wedding");
  await page.getByLabel("Event date").fill("2026-12-20");
  await page.getByLabel("Package name (shown to the customer)").fill("Wedding Gold");
  await page.getByLabel("Package details — one inclusion per line").fill("Full day coverage\nCandid album");
  await page.getByLabel("Package price (₹)").fill("50000");
  await page.getByTestId("admin-add-item").click();
  await page.getByLabel("Item name").fill("Extra album sheet");
  await page.getByLabel("Quantity").fill("4");
  await page.getByLabel("Price each").fill("500");
  await expect(page.getByTestId("admin-total-calc")).toContainText("52,000");
  await page.getByTestId("admin-save").click();
  await expect(page.getByTestId("admin-detail")).toContainText("Test Customer");
  const save = calls.filter((c) => c.action === "admin.saveOrder").pop() as O;
  expect(save.packageTotal).toBe("50000");
  expect(save.items).toEqual([{ name: "Extra album sheet", qty: "4", price: "500" }]);
  await expect(page.getByTestId("admin-item-list")).toContainText("Extra album sheet");
  await expect(page.getByTestId("admin-item-list")).toContainText("2,000");
  const wa = await page.getByTestId("admin-wa-invoice").getAttribute("href");
  expect(wa).toContain("https://wa.me/919876543210?text=");
  expect(decodeURIComponent(wa || "")).toContain("Extra album sheet");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("admin-pdf-invoice").click()]);
  expect(dl.suggestedFilename()).toBe("BCP-Invoice-BCP-2026-0201.pdf");
  const [dl2] = await Promise.all([page.waitForEvent("download"), page.getByTestId("admin-pdf-quotation").click()]);
  expect(dl2.suggestedFilename()).toBe("BCP-Quotation-BCP-2026-0201.pdf");
});

test("admin edits package details, adds an additional item, a customer message and a delivery plan", async ({ page }) => {
  const calls = await setup(page, [mk({ packageName: "Baby Gold", packageDetails: ["2 hr shoot"], packageTotal: 12000 })]);
  await page.goto("/admin/");
  await page.getByTestId("admin-row").click();
  await page.getByTestId("admin-add-request").click();
  await expect(page.getByTestId("admin-details-form")).toBeVisible();
  await page.getByLabel("Item name").fill("Extra album sheet");
  await page.getByLabel("Quantity").fill("2");
  await page.getByLabel("Price each").fill("500");
  await page.getByLabel("50% · Photo delivery").fill("30 edited photos");
  await page.getByLabel("Message for the customer (shown on their portal)").fill("Your video will be ready by 12 Dec.");
  await page.getByLabel("Package details — one inclusion per line").fill("2 hr shoot\n30 photos");
  await expect(page.getByTestId("admin-total-calc")).toContainText("13,000");
  await page.getByTestId("admin-details-save").click();
  await expect(page.getByTestId("admin-item-list")).toContainText("Extra album sheet");
  await expect(page.getByTestId("admin-note")).toContainText("12 Dec");
  await expect(page.getByTestId("admin-milestones")).toContainText("Delivers: 30 edited photos");
  const c = calls.filter((x) => x.action === "admin.saveDetails").pop() as O;
  expect(c.ref).toBe("BCP-2026-0148"); expect(c.packageTotal).toBe("12000");
  expect((c.deliveryPlan as O).photos).toBe("30 edited photos");
});

test("admin picks a website package, adds its add-on and a discount, and sees the payment plan", async ({ page }) => {
  const calls = await setup(page, [mk({ packageName: "Old", packageDetails: [], packageTotal: 12000 })]);
  await page.goto("/admin/");
  await page.getByTestId("admin-row").click();
  await page.getByTestId("admin-edit-details").click();
  await page.getByTestId("admin-pick").selectOption({ label: "Baby Shoot Package — ₹5,499" });
  await expect(page.getByLabel("Package name (shown to the customer)")).toHaveValue("Baby Shoot Package");
  await expect(page.getByLabel("Package price (₹)")).toHaveValue("5499");
  await expect(page.getByLabel("Package details — one inclusion per line")).toHaveValue(/Candid photography[\s\S]*Personalized calendar/);
  await page.getByTestId("admin-addon-calendar").click();
  await expect(page.getByLabel("Item name")).toHaveValue("Calendar");
  await page.getByTestId("admin-discount-offer").click();
  await expect(page.getByTestId("admin-total-calc")).toContainText("549.90");
  await expect(page.getByTestId("admin-total-calc")).toContainText("Website offer");
  // 5499 - 549.9 = 4949.1 net; + 500 calendar = 5449.1
  await expect(page.getByTestId("admin-total-calc")).toContainText("5,449.10");
  await expect(page.getByTestId("admin-split")).toContainText("494.91");
  await page.getByTestId("admin-details-save").click();
  const c = calls.filter((x) => x.action === "admin.saveDetails").pop() as O;
  expect(c.packageTotal).toBe("5499");
  expect(c.discount).toEqual({ label: "Website offer", type: "percent", value: "10" });
  expect(c.items).toEqual([{ name: "Calendar", qty: "1", price: "500" }]);
});
