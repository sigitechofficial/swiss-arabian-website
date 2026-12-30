import { describe, expect, it } from "vitest";
import { deliverySaving, deliveryAfterDiscount, moneySummaryRows, offersCoverDiscount, payableDiffers } from "./moneySummaryRows";

const kinds = (rows: ReturnType<typeof moneySummaryRows>) => rows.map((row) => row.kind);

describe("moneySummaryRows: one set of money rows for every summary, both brands (UAE-G1079)", () => {
  it("a bag with a free-delivery offer: delivery fee, then its delivery discount (D81, D109)", () => {
    const rows = moneySummaryRows({ subtotal: 252, discount: 0, shipping: 15, shippingEstimated: true, shippingDiscount: 15, total: 252 });
    expect(kinds(rows)).toEqual(["subtotal", "shipping", "shippingDiscount", "total"]);
    expect(rows[1]).toEqual({ kind: "shipping", state: "charged", amount: 15, estimated: true });
    expect(rows[2]).toEqual({ kind: "shippingDiscount", amount: 15 });
    expect(rows.at(-1)).toEqual({ kind: "total", amount: 252, final: true });
  });

  it("no delivery option: the row says so instead of a free delivery (ST-45)", () => {
    const rows = moneySummaryRows({ subtotal: 40, discount: 0, shippingUnavailable: true, total: 42 });
    expect(rows[1]).toEqual({ kind: "shipping", state: "unavailable", amount: null, estimated: false });
  });

  it("no second Discount row when the offers are listed one by one (AUD-05); a coupon keeps its row", () => {
    expect(kinds(moneySummaryRows({ subtotal: 340, discount: 34, offersListed: true, total: 306 }))).toEqual(["subtotal", "total"]);
    expect(moneySummaryRows({ subtotal: 340, discount: 34, couponCode: " SAVE10 ", total: 306 })[1]).toEqual({
      kind: "discount",
      amount: 34,
      couponCode: "SAVE10",
    });
  });

  it("tenders follow the total, then rounding and the amount due (D82: what was charged)", () => {
    const rows = moneySummaryRows({
      subtotal: 340,
      discount: 34,
      shipping: 0,
      total: 306,
      loyalty: { points: 500, amount: 5 },
      giftCards: [{ key: "g1", maskedCode: "••••4RDB", amount: 50 }],
      payableRounding: -0.005,
      amountPayable: 250.995,
    });
    expect(kinds(rows)).toEqual(["subtotal", "discount", "shipping", "total", "loyalty", "giftCard", "rounding", "amountDue"]);
    expect(rows.find((row) => row.kind === "total")).toEqual({ kind: "total", amount: 306, final: false });
    expect(rows.find((row) => row.kind === "rounding")).toEqual({ kind: "rounding", amount: 0.005 });
  });

  it("store credit is a payment after the gift cards, never a discount", () => {
    const rows = moneySummaryRows({
      subtotal: 100,
      discount: 0,
      total: 100,
      giftCards: [{ key: "g1", amount: 30 }],
      storeCredit: 50,
      amountPayable: 20,
    });
    expect(kinds(rows)).toEqual(["subtotal", "total", "giftCard", "storeCredit", "amountDue"]);
    expect(rows.find((row) => row.kind === "storeCredit")).toEqual({ kind: "storeCredit", amount: 50 });
    expect(kinds(moneySummaryRows({ subtotal: 100, discount: 0, total: 100, storeCredit: 0, amountPayable: 100 }))).toEqual([
      "subtotal",
      "total",
    ]);
  });

  it("no tender rows when what is paid equals the total", () => {
    const rows = moneySummaryRows({ subtotal: 100, discount: 0, total: 100, giftCards: [{ key: "g", amount: 0 }], amountPayable: 100 });
    expect(kinds(rows)).toEqual(["subtotal", "total"]);
  });

  it("delivery: free at 0, 'at checkout' with no figure, no row when not part of the summary", () => {
    expect(moneySummaryRows({ subtotal: 10, discount: 0, shipping: 0, total: 10 })[1]).toMatchObject({ kind: "shipping", state: "free" });
    expect(moneySummaryRows({ subtotal: 10, discount: 0, shipping: null, total: 10 })[1]).toMatchObject({ kind: "shipping", state: "atCheckout" });
    expect(kinds(moneySummaryRows({ subtotal: 10, discount: 0, total: 10 }))).toEqual(["subtotal", "total"]);
  });

  it("delivery offers listed above: delivery reads its net and no second Delivery discount row (D137)", () => {
    const rows = moneySummaryRows({ subtotal: 252, discount: 0, shipping: 15, shippingDiscount: 15, deliveryOffersListed: true, total: 252 });
    expect(kinds(rows)).toEqual(["subtotal", "shipping", "total"]);
    expect(rows[1]).toMatchObject({ kind: "shipping", state: "free", amount: 0 });
  });

  it("a delivery discount is never more than the delivery charged, and never without one", () => {
    expect(moneySummaryRows({ subtotal: 10, discount: 0, shipping: 15, shippingDiscount: 20, total: 10 })[2]).toEqual({ kind: "shippingDiscount", amount: 15 });
    expect(kinds(moneySummaryRows({ subtotal: 10, discount: 0, shipping: 0, shippingDiscount: 15, total: 10 }))).toEqual(["subtotal", "shipping", "total"]);
  });

  it("tax only with an amount; free gifts; the offers' saving last", () => {
    const rows = moneySummaryRows({
      subtotal: 100,
      discount: 0,
      tax: { amount: 4.76, pricesIncludeTax: true, taxLabel: "VAT" },
      freeGifts: [{ name: "Pouch", quantity: 1 }],
      total: 100,
      totalSavings: 12,
    });
    expect(kinds(rows)).toEqual(["subtotal", "tax", "freeGift", "total", "savings"]);
    expect(kinds(moneySummaryRows({ subtotal: 1, discount: 0, tax: { amount: 0, pricesIncludeTax: false }, total: 1 }))).toEqual(["subtotal", "total"]);
  });

  it("three-decimal currencies keep their amounts (KWD)", () => {
    const rows = moneySummaryRows({ subtotal: 10.125, discount: 0, total: 10.125, payableRounding: -0.005, amountPayable: 10.12 });
    expect(rows.find((row) => row.kind === "amountDue")).toEqual({ kind: "amountDue", amount: 10.12 });
  });
});

describe("helpers", () => {
  it("offersCoverDiscount within half a minor unit", () => {
    expect(offersCoverDiscount(34, 34)).toBe(true);
    expect(offersCoverDiscount(33.999, 34)).toBe(true);
    expect(offersCoverDiscount(30, 34)).toBe(false);
    expect(offersCoverDiscount(0, 0)).toBe(false);
  });
  it("payableDiffers", () => {
    expect(payableDiffers(306, 256)).toBe(true);
    expect(payableDiffers(306, 306)).toBe(false);
    expect(payableDiffers(306, null)).toBe(false);
  });
  it("deliveryAfterDiscount", () => {
    expect(deliveryAfterDiscount(15, 15)).toBe(0);
    expect(deliveryAfterDiscount(15, 5)).toBe(10);
    expect(deliveryAfterDiscount(15, 20)).toBe(0);
    expect(deliveryAfterDiscount(null, 5)).toBeNull();
  });
});

describe("free delivery's own fee (owner 2026-12-17: struck out and counted)", () => {
  const base = { subtotal: 300, discount: 0, total: 300 };
  const shippingRow = (input: object) => moneySummaryRows({ ...base, ...input }).find((row) => row.kind === "shipping");

  it("is struck out beside Free, and saves the whole fee", () => {
    expect(shippingRow({ shipping: 0, deliveryListFee: 16 })).toMatchObject({ state: "free", was: 16 });
    expect(deliverySaving(16, 0, 0)).toBe(16);
    // A delivery offer listed above the totals takes the fee off.
    expect(shippingRow({ shipping: 16, shippingDiscount: 16, deliveryOffersListed: true, deliveryListFee: 16 })).toMatchObject({ state: "free", was: 16 });
    expect(deliverySaving(16, 16, 16)).toBe(16);
  });

  it("claims nothing when delivery is charged in full, or its fee is not known", () => {
    expect(shippingRow({ shipping: 16, deliveryListFee: 16 })).not.toHaveProperty("was");
    expect(shippingRow({ shipping: 0, deliveryListFee: null })).not.toHaveProperty("was");
    expect(deliverySaving(16, 16, 0)).toBe(0);
    expect(deliverySaving(null, 0, 0)).toBe(0);
    expect(deliverySaving(16, null, 0)).toBe(0);
  });
});
