import { describe, expect, it } from "vitest";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import type { SapilMoney } from "../commerce/shared";
import { orderSteps, orderTenders, orderTotals } from "./orderParts";

const t = ((key: string, values?: Record<string, unknown>) =>
  values ? `${key} ${JSON.stringify(values)}` : key) as unknown as SapilTranslator;
const money = ((value: number, currency: string) => `${currency} ${value.toFixed(2)}`) as SapilMoney;
const base = { subtotal: "216", discount: "0", shipping: "0", tax: "0", total: "216" };

describe("orderTenders", () => {
  it("shows nothing when the payment method paid everything", () => {
    expect(orderTenders(t, money, { ...base, amountPayable: "216" }, "AED", "Card")).toEqual({ rows: [], charged: null });
    expect(orderTenders(t, money, { ...base, giftCardApplied: "50" }, "AED", "Card").rows).toEqual([]);
  });

  it("lists gift card, points and what the payment method took", () => {
    const out = orderTenders(t, money, { ...base, giftCardApplied: "200", loyaltyApplied: "6", amountPayable: "10" }, "AED", "Card");
    expect(out.charged).toBe(10);
    // The shared order of every summary (UAE-G1079): points, then gift cards, then what was charged.
    expect(out.rows.map((row) => [row.key, row.label, row.value])).toEqual([
      ["points", "account.odPaidPoints", "−AED 6.00"],
      ["gc-gc", "account.odPaidGiftCard", "−AED 200.00"],
      ["charged", "Card", "AED 10.00"],
    ]);
  });

  it("handles an order paid in full by gift card", () => {
    const out = orderTenders(t, money, { ...base, giftCardApplied: "216", amountPayable: "0" }, "AED", "Gift card");
    expect(out.charged).toBe(0);
    // Only the gift card: no second line for a payment method that took nothing.
    expect(out.rows.map((row) => [row.key, row.value])).toEqual([["gc-gc", "−AED 216.00"]]);
  });

  it("says what goes back for items cancelled after the order was placed", () => {
    const totals = { ...base, total: "150", giftCardApplied: "230", amountPayable: "0" };
    const back = (hasCancelledItems: boolean) =>
      orderTenders(t, money, totals, "AED", "Gift card", null, hasCancelledItems).rows.find((row) => row.key === "cancelled-refund");
    expect(back(true)).toMatchObject({ label: "account.odCancelledRefund", value: "AED 80.00" });
    expect(back(false)).toBeUndefined();
  });
});

describe("orderTotals tax (UAE-G451)", () => {
  const labels = { en: "VAT", ar: "ضريبة القيمة المضافة" };

  it("shows an inclusive market's tax as a note with the market's label, not as an added row", () => {
    // The order's own numbers do not add up (a rounding adjustment): inclusion is read from the order's tax display.
    const totals = { subtotal: "100", discount: "0", shipping: "0", tax: "4.76", total: "99.99" };
    const out = orderTotals(t, money, totals, "AED", { pricesIncludeTax: true, taxLabel: "VAT", taxLabels: labels }, "ar");
    expect(out.rows.map((row) => row.key)).not.toContain("tax");
    expect(out.vatNote).toBe('account.odTaxIncludedLabel {"amount":"AED 4.76","label":"ضريبة القيمة المضافة"}');
  });

  it("adds an exclusive market's tax as a row named by the market", () => {
    const totals = { subtotal: "100", discount: "0", shipping: "0", tax: "5", total: "105" };
    const out = orderTotals(t, money, totals, "USD", { pricesIncludeTax: false, taxLabel: "Sales tax", taxLabels: { en: "Sales tax" } }, "en");
    expect(out.rows.find((row) => row.key === "tax")).toMatchObject({ label: "Sales tax", value: "USD 5.00" });
    expect(out.vatNote).toBeUndefined();
  });
});

describe("orderSteps (the shared tracker rule in Sapil's words)", () => {
  it("marks Preparing current for an order at Preparing, with Shipped upcoming", () => {
    expect(orderSteps(t, 2).map((step) => [step.label, step.state])).toEqual([
      ["account.stepPlaced", "done"],
      ["account.stepConfirmed", "done"],
      ["account.stepPreparing", "current"],
      ["account.stepShipped", "upcoming"],
      ["account.stepDelivered", "upcoming"],
    ]);
  });
});

describe("orderSteps for a closed order at Shipped (V25)", () => {
  it("does not promise a parcel on its way once the order is over", () => {
    const shipped = orderSteps(t, 3, { active: false, note: null }).find((step) => step.key === "Shipped");
    expect(shipped).toMatchObject({ state: "current", detail: "account.stepShippedClosedHint" });
    expect(orderSteps(t, 3).find((step) => step.key === "Shipped")?.detail).toBe("account.stepShippedHint");
    // Nor one that already waits at its pickup point.
    expect(orderSteps(t, 3, { active: true, note: "READY_TO_COLLECT" }).find((step) => step.key === "Shipped")?.detail).toBe(
      "account.stepShippedReadyHint",
    );
    // A delivered order keeps every hint as it is.
    expect(orderSteps(t, 4, { active: false, note: null }).find((step) => step.key === "Shipped")?.detail).toBe("account.stepShippedHint");
  });
});
