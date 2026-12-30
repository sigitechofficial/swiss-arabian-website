import { describe, expect, it } from "vitest";
import { moneySummaryRows } from "@/features/promotions/utils/moneySummaryRows";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import { toSapilSummaryRows } from "./summaryRows";

const t = ((key: string, params?: Record<string, unknown>) => (params ? `${key}:${JSON.stringify(params)}` : key)) as unknown as SapilTranslator;
const money = (amount: number | null | undefined, currency: string | null | undefined) => `${currency} ${amount}`;
const labels = (rows: { label: unknown; value: unknown }[]) => rows.map((row) => `${String(row.label)}=${String(row.value)}`);

describe("Sapil words for the shared money rows (UAE-G1079)", () => {
  it("bag: delivery and its discount row (D81), the grand figure is what is paid", () => {
    const out = toSapilSummaryRows(
      moneySummaryRows({ subtotal: 252, discount: 0, shipping: 15, shippingEstimated: true, shippingDiscount: 15, total: 252 }),
      { surface: "bag", t, money, currency: "AED", locale: "en" },
    );
    expect(labels(out.rows)).toEqual(["bag.subtotal=AED 252", "bag.deliveryStandard=AED 15", "checkout.deliveryDiscount=−AED 15"]);
    expect(out.grand).toBe(252);
    expect(out.after).toEqual([]);
  });

  it("checkout without a delivery option never reads Free (ST-45)", () => {
    const out = toSapilSummaryRows(
      moneySummaryRows({ subtotal: 40, discount: 0, shippingUnavailable: true, total: 42 }),
      { surface: "checkout", t, money, currency: "AED", locale: "en" },
    );
    expect(labels(out.rows)).toEqual(["checkout.subtotal=AED 40", "checkout.delivery=checkout.deliveryUnavailable"]);
  });

  it("checkout with tenders: the total row, tenders, rounding; the grand figure is the amount due", () => {
    const out = toSapilSummaryRows(
      moneySummaryRows({
        subtotal: 100,
        discount: 0,
        shipping: 0,
        total: 100,
        loyalty: { points: 300, amount: 3 },
        giftCards: [{ key: "g", maskedCode: "••12", amount: 20 }],
        amountPayable: 77,
      }),
      { surface: "checkout", t, money, currency: "AED", locale: "en" },
    );
    expect(out.rows.map((row) => row.key)).toEqual(["sub", "ship", "total", "points", "gc-g"]);
    expect(out.grand).toBe(77);
  });

  it("order: rows up to the total, then tenders and what the payment method collected", () => {
    const out = toSapilSummaryRows(
      moneySummaryRows({ subtotal: 340, discount: 34, shipping: 0, total: 306, giftCards: [{ key: "gc", amount: 50 }], amountPayable: 256 }),
      { surface: "order", t, money, currency: "AED", locale: "en", paymentLabel: "Card" },
    );
    expect(out.rows.map((row) => row.key)).toEqual(["sub", "disc", "ship"]);
    expect(out.grand).toBe(306);
    expect(labels(out.after)).toEqual(["account.odPaidGiftCard=−AED 50", "Card=AED 256"]);
  });

  it("order: a replacement order shows what the item sent back covered", () => {
    const out = toSapilSummaryRows(
      moneySummaryRows({ subtotal: 110, discount: 0, total: 110, exchangeCredit: 70, amountPayable: 40 }),
      { surface: "order", t, money, currency: "AED", locale: "en", paymentLabel: "Cash" },
    );
    expect(labels(out.after)).toEqual(["account.odExchangeCredit=−AED 70", "Cash=AED 40"]);
  });

  it("an included tax is a note, an added tax a row", () => {
    const included = toSapilSummaryRows(
      moneySummaryRows({ subtotal: 105, discount: 0, tax: { amount: 5, pricesIncludeTax: true, taxLabel: "VAT" }, total: 105 }),
      { surface: "order", t, money, currency: "AED", locale: "en" },
    );
    expect(included.rows.map((row) => row.key)).toEqual(["sub"]);
    expect(included.taxIncludedNote).toContain("account.odTaxIncludedLabel");
    const added = toSapilSummaryRows(
      moneySummaryRows({ subtotal: 100, discount: 0, tax: { amount: 5, pricesIncludeTax: false, taxLabel: "VAT" }, total: 105 }),
      { surface: "checkout", t, money, currency: "AED", locale: "en" },
    );
    expect(labels(added.rows)).toContain("VAT=AED 5");
  });

  // Owner 2026-12-14: the bag's subtotal shows the old figure struck and the new one after it.
  it("bag: the subtotal after offers, the old one struck; none struck when nothing is taken off", () => {
    const rows = moneySummaryRows({ subtotal: 316, discount: 42, shipping: 0, shippingEstimated: true, total: 274 });
    const sub = toSapilSummaryRows(rows, { surface: "bag", t, money, currency: "AED", locale: "en", subtotalNet: 274 }).rows[0];
    expect(sub).toMatchObject({ key: "sub", value: "AED 274", was: "AED 316" });
    const plain = toSapilSummaryRows(rows, { surface: "bag", t, money, currency: "AED", locale: "en", subtotalNet: 316 }).rows[0];
    expect(plain).toMatchObject({ key: "sub", value: "AED 316" });
    expect(plain.was).toBeUndefined();
  });
});
