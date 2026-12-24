import { describe, expect, it } from "vitest";
import type { AfterSalesOptions } from "../types/afterSales";
import { englishTranslator } from "@/lib/i18n/messages";
import { resolveAfterSalesActions } from "./afterSalesOptions";

const NOT_SHIPPED_MESSAGE = englishTranslator("afterSales.notShipped");

const ok = { allowed: true, code: null, message: null, eligibleUntil: null };
const no = (code: string, message: string) => ({
  allowed: false,
  code,
  message,
  eligibleUntil: null,
});
const opts = (
  returns: AfterSalesOptions["returns"],
  exchanges: AfterSalesOptions["exchanges"],
): AfterSalesOptions => ({
  orderId: "o1",
  orderNumber: "N1",
  signedIn: false,
  returns,
  exchanges,
});

describe("resolveAfterSalesActions", () => {
  it("falls back to the order status while the answer is loading", () => {
    expect(resolveAfterSalesActions(undefined, "SHIPPED")).toEqual({
      canReturn: true,
      canExchange: true,
      notes: [],
    });
    expect(resolveAfterSalesActions(undefined, "NOT_YET").notes).toEqual([NOT_SHIPPED_MESSAGE]);
  });

  it("shows only what the market allows, with the reason for the other", () => {
    const r = resolveAfterSalesActions(
      opts(ok, no("EXCHANGES_DISABLED", "Online exchanges aren't available.")),
      "SHIPPED",
    );
    expect(r).toEqual({
      canReturn: true,
      canExchange: false,
      notes: ["Online exchanges aren't available for this order. Please contact customer service and we'll help you."],
    });
  });

  it("shows one note when both are blocked for the same reason", () => {
    const msg = "Sign in to your account.";
    const r = resolveAfterSalesActions(
      opts(no("AFTER_SALES_SIGN_IN_REQUIRED", msg), no("AFTER_SALES_SIGN_IN_REQUIRED", msg)),
      "SHIPPED",
    );
    expect(r).toEqual({
      canReturn: false,
      canExchange: false,
      notes: ["Sign in to your account to request a return or an exchange."],
    });
  });

  it("uses friendly wording for order-state blocks", () => {
    const r = resolveAfterSalesActions(
      opts(no("ORDER_NOT_ELIGIBLE", "Order is not eligible…"), no("ORDER_NOT_ELIGIBLE", "x")),
      "NOT_YET",
    );
    expect(r.notes).toEqual([NOT_SHIPPED_MESSAGE]);
  });

  it("words every reason in the shopper's language by its code, with the last day when closed", () => {
    const closed = { ...no("RETURN_WINDOW_CLOSED", "The return period ended on 2026-12-04."), eligibleUntil: "2026-12-04T19:59:59.000Z" };
    const r = resolveAfterSalesActions(opts(closed, ok), "SHIPPED", undefined, () => "4 December 2026");
    expect(r.notes).toEqual([
      "The return period for this order ended on 4 December 2026. Please contact customer service and we'll help you.",
    ]);
  });

  it("says when nothing is left to return: returned, exchanged or refunded", () => {
    const r = resolveAfterSalesActions(
      opts(no("NOTHING_LEFT_TO_REQUEST", "x"), no("NOTHING_LEFT_TO_REQUEST", "x")),
      "SHIPPED",
    );
    expect(r).toEqual({
      canReturn: false,
      canExchange: false,
      notes: ["Everything on this order was already returned, exchanged or refunded."],
    });
  });

  it("falls back to the backend's sentence for a code it does not know yet", () => {
    expect(resolveAfterSalesActions(opts(no("SOMETHING_NEW", "A new reason."), ok), "SHIPPED").notes).toEqual(["A new reason."]);
  });

  it("never says 'after this order ships' for an order that will not ship", () => {
    const notEligible = no("ORDER_NOT_ELIGIBLE", "Not eligible.");
    // Cancelled, refunded or not delivered: the plain "not available" sentence.
    expect(resolveAfterSalesActions(opts(notEligible, notEligible), "OFF_PATH").notes).toEqual([
      "Return and exchange requests aren't available for this order.",
    ]);
    expect(resolveAfterSalesActions(undefined, "OFF_PATH")).toEqual({
      canReturn: false,
      canExchange: false,
      notes: ["Return and exchange requests aren't available for this order."],
    });
    // Not shipped yet, but it will: the "after this order ships" sentence.
    expect(resolveAfterSalesActions(opts(notEligible, notEligible), "NOT_YET").notes).toEqual([NOT_SHIPPED_MESSAGE]);
  });
});
