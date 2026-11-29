import { test, expect, type Page } from "@playwright/test";
import { deriveProgress, parseEventDate } from "../src/lib/account/progress";
import type { Order } from "../src/lib/account/api";

const order = (o: Partial<Order> = {}): Order => ({
  reference: "BCP-2026-0148", customerName: "Priya Raman", eventType: "Baby Shoot", eventDate: "15 Mar 2026",
  total: 12000, paid: 5000, balance: 7000, status: "NOT_SUBMITTED", utr: "", submittedAt: "", claimedAmount: 0,
  history: [{ kind: "earlier", at: "", amount: 5000, utr: "" }], reviewNote: "", driveUrl: "", ...o,
});

async function mockApi(page: Page, o: Order, onCall?: (b: { action: string; ref?: string; phone?: string }) => void) {
  await page.route("https://script.google.com/**", async (route) => {
    const body = JSON.parse(route.request().postData() || "{}");
    onCall?.(body);
    const reply = (j: unknown) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(j) });
    if (body.action === "lookup") {
      if (body.phone !== "9999999999") return reply({ ok: false, error: "not_found", message: "We couldn't find that booking. Check the reference and phone number." });
      return reply({ ok: true, data: { token: "tok", order: o } });
    }
    return reply({ ok: true, data: { order: o } });
  });
}

const login = async (page: Page, phone = "9999999999") => {
  await page.goto("/account/");
  await page.getByLabel("Booking reference").fill("bcp-2026-0148");
  await page.getByLabel("Mobile number").fill(phone);
  await page.getByTestId("acct-submit").click();
};

test("progress is derived from real order data only", () => {
  expect(parseEventDate("15 Mar 2026")?.getMonth()).toBe(2);
  expect(parseEventDate("sometime soon")).toBeNull();
  expect(parseEventDate("25/10/2026")?.getMonth()).toBe(9);
  expect(parseEventDate("2026-10-26")?.getDate()).toBe(26);
  const today = new Date(2026, 5, 1);
  const s = deriveProgress(order(), today);
  expect(s.map((x) => x.state)).toEqual(["done", "done", "done", "current", "upcoming", "upcoming"]);
  const future = deriveProgress(order({ eventDate: "20 Dec 2026", paid: 0, balance: 12000, history: [] }), today);
  expect(future.map((x) => x.state)).toEqual(["done", "current", "upcoming", "upcoming", "upcoming", "upcoming"]);
  const done = deriveProgress(order({ status: "APPROVED", paid: 12000, balance: 0, driveUrl: "https://drive.google.com/x" }), today);
  expect(done.every((x) => x.state === "done")).toBe(true);
});

test("login rejects bad input and shows backend errors", async ({ page }) => {
  await mockApi(page, order());
  await page.goto("/account/");
  await page.getByTestId("acct-submit").click();
  await expect(page.getByText("Enter your booking reference.")).toBeVisible();
  await expect(page.getByText("10-digit mobile number")).toBeVisible();
  await login(page, "8888888888");
  await expect(page.getByTestId("acct-form-error")).toContainText("couldn't find");
});

test("customer sees status, progress and payment QR; session persists; sign out works", async ({ page }) => {
  const calls: string[] = [];
  await mockApi(page, order(), (b) => calls.push(b.action));
  await login(page);
  await expect(page.getByTestId("acct-order")).toBeVisible();
  await expect(page.getByTestId("acct-ref")).toHaveText("BCP-2026-0148");
  await expect(page.getByTestId("acct-status")).toHaveText("Payment due");
  await expect(page.getByTestId("acct-balance")).toHaveText("₹7,000");
  await expect(page.getByTestId("acct-steps").locator("li")).toHaveCount(6);
  await expect(page.getByTestId("acct-pay")).toBeVisible();
  await expect(page.getByTestId("acct-qr")).toBeVisible();
  await expect(page.getByTestId("acct-upi")).toHaveText("7094295334@okbizaxis");
  await expect(page.getByTestId("acct-proof-form")).toBeVisible();
  expect(await page.getByTestId("acct-paid").getAttribute("href")).toContain("BCP-2026-0148");
  expect(calls[0]).toBe("lookup");
  await page.reload();
  await expect(page.getByTestId("acct-order")).toBeVisible();
  expect(calls).toContain("status");
  await page.getByTestId("acct-logout").click();
  await expect(page.getByTestId("acct-login")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("acct-login")).toBeVisible();
});

test("approved order shows photos and hides payment", async ({ page }) => {
  await mockApi(page, order({ status: "APPROVED", paid: 12000, balance: 0, driveUrl: "https://drive.google.com/drive/folders/abc" }));
  await login(page);
  await expect(page.getByTestId("acct-status")).toHaveText("Fully paid");
  await expect(page.getByTestId("acct-photos")).toHaveAttribute("href", /drive\.google\.com/);
  await expect(page.getByTestId("acct-pay")).toHaveCount(0);
});

test("pending payment hides the QR and offers a status check", async ({ page }) => {
  await mockApi(page, order({ status: "PENDING", claimedAmount: 7000 }));
  await login(page);
  await expect(page.getByTestId("acct-status")).toHaveText("Payment under review");
  await expect(page.getByTestId("acct-pay")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Check status now" })).toBeVisible();
});

test("page has no horizontal overflow when signed in", async ({ page }) => {
  await mockApi(page, order());
  await login(page);
  await expect(page.getByTestId("acct-order")).toBeVisible();
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});

test("production stage from the studio shows in the progress", () => {
  const s = deriveProgress(order({ stage: "Album design" }), new Date(2026, 5, 1));
  const p = s.find((x) => x.key === "production")!;
  expect(p.note).toContain("Album design");
  expect(deriveProgress(order({ stage: "Delivered" }), new Date(2026, 5, 1)).find((x) => x.key === "production")!.state).toBe("done");
});

test("customer can submit payment proof from the account page", async ({ page }) => {
  let proof: { action: string; utr?: string; amount?: number; image?: { mime: string; data: string } } | null = null;
  await page.route("https://script.google.com/**", async (route) => {
    const body = JSON.parse(route.request().postData() || "{}");
    const reply = (j: unknown) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(j) });
    if (body.action === "lookup") return reply({ ok: true, data: { token: "tok", order: order() } });
    if (body.action === "submitProof") { proof = body; return reply({ ok: true, data: { order: order({ status: "PENDING", claimedAmount: 2000 }) } }); }
    return reply({ ok: true, data: { order: proof ? order({ status: "PENDING", claimedAmount: 2000 }) : order() } });
  });
  await login(page);
  await page.getByTestId("acct-proof-submit").click();
  await expect(page.getByText("Enter only the last 5 digits")).toBeVisible();
  await expect(page.getByText("Choose your payment screenshot.")).toBeVisible();
  await page.getByTestId("acct-mode-custom").check();
  await page.getByLabel("Amount paid (₹)").fill("99999");
  await page.getByLabel("UTR (last 5 digits)").fill("12345");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.getByLabel("Payment screenshot").setInputFiles({ name: "pay.png", mimeType: "image/png", buffer: png });
  await page.getByLabel("Amount paid (₹)").fill("2000");
  await page.getByTestId("acct-proof-submit").click();
  await expect(page.getByTestId("acct-status")).toHaveText("Payment under review");
  expect(proof).not.toBeNull();
  expect(proof!.utr).toBe("12345");
  expect(proof!.amount).toBe(2000);
  expect(proof!.image!.mime).toBe("image/jpeg");
});
