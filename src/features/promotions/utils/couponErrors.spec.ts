import { describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import { ApiClientError } from "@/lib/api/apiError";
import { createTranslator } from "@/lib/i18n/messages";
import { couponErrorMessage } from "./couponErrors";
import { aed, sar } from "@/test/money";

describe("coupon error copy", () => {
  it("shows the server's wording of the reason (already in the page's language)", () => {
    const error = new ApiClientError(422, {
      code: "COUPON_NOT_APPLICABLE_PAYMENT_METHOD_REQUIRED",
      message: "Choose an eligible payment method at checkout to use this code.",
      context: { reason: "PAYMENT_METHOD_REQUIRED" },
    });
    expect(couponErrorMessage(error, "AED")).toBe("Choose an eligible payment method at checkout to use this code.");
  });

  it("says how much more to spend on a minimum-order code", () => {
    const error = new ApiClientError(422, {
      code: "COUPON_NOT_APPLICABLE_MIN_ORDER",
      message: "Add more to your bag to use this code.",
      context: { reason: "MIN_ORDER", remainingAmount: "75.00", minOrderAmount: "300.00" },
    });
    expect(couponErrorMessage(error, "AED")).toBe(`Spend ${aed("75.00")} more to use this code.`);
    // The amount keeps its own order inside the Arabic sentence (bidi isolate, UAE-G922).
    // "Add X to your order": the amount still to spend, not the code's minimum (J-UX6). The amount
    // keeps its own order inside the Arabic sentence (bidi isolate, UAE-G922).
    expect(couponErrorMessage(error, "SAR", createTranslator("ar", ar))).toBe(`أضف \u2068${sar("75.00")}\u2069 إلى طلبك لاستخدام هذا الرمز.`);
  });

  it("names the minimum when the server sends no remaining amount (gap 78)", () => {
    const error = new ApiClientError(422, {
      code: "COUPON_NOT_APPLICABLE_MIN_ORDER",
      message: "Add more to your bag to use this code.",
      context: { reason: "MIN_ORDER", minOrderAmount: "500.00" },
    });
    expect(couponErrorMessage(error, "SAR")).toBe(`This code needs an order of ${sar("500.00")} or more.`);
  });

  it("names the better offer and both savings when the server sends them (contract C4)", () => {
    const error = new ApiClientError(422, {
      code: "COUPON_NOT_APPLICABLE",
      message: "This code is valid, but a better offer is already applied.",
      context: {
        reason: "BETTER_OFFER_APPLIED",
        code: "ATC20",
        winnerCode: "PD_BUY_3",
        winnerLabel: "Buy 3 Get 15% Off",
        winnerSaving: "146.25",
        offerSaving: "120.00",
      },
    });
    expect(couponErrorMessage(error, "SAR")).toBe(
      `ATC20 wasn’t applied: Buy 3 Get 15% Off saves you more (${sar("146.25")} vs ${sar("120.00")}).`,
    );
  });

  it("reads the winner from the response's data, as the API sends it (C4 final)", () => {
    const error = new ApiClientError(
      422,
      { code: "PROMOTION_CONFLICT", message: "This code is valid, but a better offer is already applied." },
      "req-1",
      {
        code: "atc20",
        reason: "BETTER_OFFER_APPLIED",
        winnerCode: "BXGY_BUY_1_GET_1",
        winnerLabel: "Buy 1 Get 1 Free",
        winnerSaving: "325.00",
        offerSaving: "130.00",
      },
    );
    expect(couponErrorMessage(error, "SAR")).toBe(
      `atc20 wasn’t applied: Buy 1 Get 1 Free saves you more (${sar("325.00")} vs ${sar("130.00")}).`,
    );
  });

  it("reads a minimum-order amount from the response's data too", () => {
    const error = new ApiClientError(
      422,
      { code: "COUPON_NOT_APPLICABLE_MIN_ORDER", message: "Add more to your bag to use this code." },
      undefined,
      { reason: "MIN_ORDER", remainingAmount: "95.00", minOrderAmount: "500.00" },
    );
    expect(couponErrorMessage(error, "SAR")).toBe(`Spend ${sar("95.00")} more to use this code.`);
  });

  it("keeps the server's sentence when the winner facts are missing", () => {
    const error = new ApiClientError(422, {
      code: "COUPON_NOT_APPLICABLE",
      message: "This code is valid, but a better offer is already applied.",
      context: { reason: "BETTER_OFFER_APPLIED", code: "ATC20", winnerCode: "PD_BUY_3" },
    });
    expect(couponErrorMessage(error, "SAR")).toBe("This code is valid, but a better offer is already applied.");
  });

  it("without the amount, keeps the server's wording", () => {
    const error = new ApiClientError(422, {
      code: "COUPON_NOT_APPLICABLE_MIN_ORDER",
      message: "Add more to your bag to use this code.",
    });
    expect(couponErrorMessage(error, "AED")).toBe("Add more to your bag to use this code.");
  });

  it("never shows raw text: no server sentence or not an API error → the shop's fallback", () => {
    expect(couponErrorMessage(new ApiClientError(502, "<html>Bad gateway</html>"), "AED")).toBe(
      "We couldn’t apply that code. Please try again.",
    );
    expect(couponErrorMessage(new Error("nope"), "AED")).toBe("We couldn’t apply that code. Please try again.");
  });
});
