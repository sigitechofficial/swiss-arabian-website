import { describe, expect, it } from "vitest";
import type { PaymentMethodOption } from "../types/checkout";
import {
  orderConfirmationDetails,
  orderPaymentState,
  paysOffline,
} from "../hooks/useOrderConfirmation";
import type { OrderResponse } from "../types/checkout";
import { defaultRowKey, paymentGroups } from "./paymentOptions";

function method(partial: Partial<PaymentMethodOption>): PaymentMethodOption {
  return {
    zonePaymentMethodId: "z",
    paymentMethodId: "p",
    providerCode: "",
    methodCode: "",
    displayName: "",
    isDefault: false,
    ...partial,
  };
}

describe("paymentGroups", () => {
  const stripe = method({
    zonePaymentMethodId: "z-stripe",
    providerCode: "stripe",
    methodCode: "stripe_card",
    displayName: "Card",
  });
  const cod = method({
    zonePaymentMethodId: "z-cod",
    providerCode: "cod",
    methodCode: "cod",
    displayName: "Cash on delivery",
  });

  const rowsOf = (methods: PaymentMethodOption[]) =>
    paymentGroups(methods, { state: "idle" }, "en").flatMap(
      (group) => group.rows,
    );

  it("lists ways to pay in one untitled group: Card, Apple Pay, Google Pay, then the others (C90)", () => {
    const groups = paymentGroups([cod, stripe], { state: "idle" }, "en");
    expect(groups).toHaveLength(1);
    expect(groups[0]!.title).toBeNull();
    expect(groups[0]!.rows.map((r) => r.kind)).toEqual([
      "card",
      "apple_pay",
      "google_pay",
      "method",
    ]);
    expect(groups[0]!.rows.slice(0, 3).every((r) => r.method === stripe)).toBe(
      true,
    );
    expect(groups[0]!.rows[3]).toEqual(
      expect.objectContaining({ kind: "method", key: "z-cod", method: cod }),
    );
  });

  it("follows the order set in the admin, whatever the method (ST-08)", () => {
    const at = (option: PaymentMethodOption, position: number) => ({ ...option, position });
    expect(rowsOf([at(cod, 0), at(stripe, 1)]).map((row) => row.key)).toEqual([
      "z-cod",
      "card@stripe",
      "apple_pay@stripe",
      "google_pay@stripe",
    ]);
    // No order set (null from the backend): the usual order.
    const none = (option: PaymentMethodOption) => ({ ...option, position: null });
    expect(rowsOf([none(cod), none(stripe)]).map((row) => row.key)).toEqual(rowsOf([cod, stripe]).map((row) => row.key));
  });

  it("shows each way to pay once when several providers offer it: the market's default, then its order (C90)", () => {
    const paymob = method({
      zonePaymentMethodId: "z-paymob",
      providerCode: "paymob",
      methodCode: "card",
      displayName: "Card",
    });
    const telr = method({
      zonePaymentMethodId: "z-telr",
      providerCode: "telr",
      methodCode: "telr_card",
      methodType: "CARD",
      displayName: "Card (Telr)",
    });
    // Paymob listed first: its card; Stripe still gives the wallets; Telr's card is not shown.
    const first = rowsOf([paymob, stripe, telr, cod]);
    expect(first.map((r) => r.key)).toEqual([
      "card@paymob",
      "apple_pay@stripe",
      "google_pay@stripe",
      "z-cod",
    ]);
    // The market's default method wins the card, wherever it is listed.
    const byDefault = rowsOf([paymob, stripe, { ...telr, isDefault: true }]);
    expect(byDefault.find((r) => r.key === "z-telr")).toMatchObject({
      title: "Credit or debit card",
    });
    expect(byDefault.filter((r) => r.title === "Credit or debit card")).toHaveLength(1);
    expect(byDefault.some((r) => /Telr|Stripe|Paymob/.test(r.title))).toBe(
      false,
    );
  });

  it("lists nothing the market does not offer (no 'coming soon' rows)", () => {
    const rows = paymentGroups([cod], { state: "idle" }, "en").flatMap(
      (group) => group.rows,
    );
    expect(rows.map((row) => row.key)).toEqual(["z-cod"]);
  });

  it("disables Tabby when pre-scoring rejects the shopper", () => {
    const tabby = method({
      zonePaymentMethodId: "z-tabby",
      providerCode: "tabby",
      methodCode: "tabby_installments",
      displayName: "Tabby",
    });
    const rows = paymentGroups(
      [tabby],
      { state: "rejected", message: { en: "No", ar: "لا" } },
      "ar",
    ).flatMap((g) => g.rows);
    const row = rows.find((r) => r.key === "z-tabby")!;
    expect(row.disabled).toBe(true);
    expect(row.tabbyState).toBe("rejected");
    expect(row.tabbyMessage).toBe("لا");
  });

  it("names Tabby with Tabby's approved wording, no plan caption (Tabby QA)", () => {
    const tabby = method({
      zonePaymentMethodId: "z-tabby",
      providerCode: "tabby",
      methodCode: "tabby_installments",
      displayName: "Tabby",
    });
    const row = (lang: "en" | "ar") =>
      paymentGroups([tabby], { state: "idle" }, lang)
        .flatMap((g) => g.rows)
        .find((r) => r.key === "z-tabby")!;
    expect(row("en").title).toBe("Pay later with Tabby");
    expect(row("ar").title).toBe("ادفع لاحقًا مع تابي");
    expect(row("en").sub).toBeUndefined();
  });

  it("opens the card row by default for card providers", () => {
    expect(defaultRowKey(stripe)).toBe("card@stripe");
    expect(defaultRowKey(cod)).toBe("z-cod");
  });
});

describe("order confirmation", () => {
  it("reads payment states and cash on delivery", () => {
    expect(orderPaymentState("PAID")).toBe("success");
    expect(orderPaymentState("DECLINED")).toBe("failed");
    expect(orderPaymentState("PENDING")).toBe("pending");
    expect(paysOffline({ providerCode: "cod", methodCode: "cod" })).toBe(true);
    expect(
      paysOffline({ providerCode: "stripe", methodCode: "stripe_card" }),
    ).toBe(false);
  });

  it("derives the greeting, links and tracker position from the order", () => {
    const order = {
      orderId: "o-1",
      orderNumber: "SP-1",
      status: "PAYMENT_PENDING",
      customerState: {
        progressStep: 0,
        stopped: null,
        active: true,
        payable: true,
        primaryAction: "PAY",
      },
      customer: {
        customerId: null,
        email: "a@b.c",
        fullName: "Mariam Al Falasi",
        isGuest: true,
      },
      addresses: [],
      lines: [{ quantity: "2" }, { quantity: "1" }],
    } as unknown as OrderResponse;
    const details = orderConfirmationDetails(order, "success");
    expect(details.firstName).toBe("Mariam");
    expect(details.trackHref).toBe("/track/SP-1");
    expect(details.itemCount).toBe(3);
    // Paid but still PAYMENT_PENDING: never behind "Confirmed".
    expect(details.currentStep).toBe(1);
  });

  // Opened again after the order was cancelled, the page still said "Your order is confirmed".
  it("an order cancelled or refunded after it was placed has ended: no progress, its own page to open", () => {
    const ended = (stopped: string | null, paymentStatus: "success" | "pending" = "success") =>
      orderConfirmationDetails(
        {
          orderId: "o-1",
          orderNumber: "SP-1",
          customerState: { progressStep: null, stopped, active: false, payable: false, primaryAction: "VIEW" },
          customer: { isGuest: true },
          lines: [],
        } as unknown as OrderResponse,
        paymentStatus,
      );
    expect(ended("REFUND_PENDING")).toMatchObject({ ended: "REFUND_PENDING", showProgress: false, orderHref: "/track/SP-1" });
    expect(ended("REFUNDED").ended).toBe("REFUNDED");
    expect(ended("CANCELLED", "pending")).toMatchObject({ ended: "CANCELLED", showProgress: false });
    // A failed payment keeps its own words and its "try again".
    expect(ended("FAILED").ended).toBeNull();
    expect(ended(null).ended).toBeNull();
  });
});
