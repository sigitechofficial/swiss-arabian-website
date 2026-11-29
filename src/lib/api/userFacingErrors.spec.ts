import { afterEach, describe, expect, it } from "vitest";
import { createTranslator, englishTranslator } from "@/lib/i18n/messages";
import { KeyedError } from "@/lib/i18n/keyedError";
import { setPageTranslator } from "@/lib/i18n/pageTranslator";
import ar from "@/messages/ar.json";
import { ApiClientError, CLIENT_ERROR_CODES } from "./apiError";
import { getUserFacingErrorMessage, knownErrorMessage } from "./userFacingErrors";

const arabic = createTranslator("ar", ar);

describe("getUserFacingErrorMessage", () => {
  afterEach(() => setPageTranslator(englishTranslator));

  it("shows the server's sentence (it is already the shopper wording, in the page's language)", () => {
    const error = new ApiClientError(409, { code: "BAG_ORDER_PAID", message: "تم الدفع، لذا أصبحت هذه الحقيبة طلبًا." });
    expect(getUserFacingErrorMessage(error)).toBe("تم الدفع، لذا أصبحت هذه الحقيبة طلبًا.");
  });

  it("prefers the shop's own wording for codes it words itself, in the page's language", () => {
    setPageTranslator(arabic);
    const stock = new ApiClientError(
      400,
      { code: "CART_INSUFFICIENT_INVENTORY", message: "server wording" },
      undefined,
      { availableQty: "0" },
    );
    expect(getUserFacingErrorMessage(stock)).toBe(ar["error.stock.outOfStock"]);
    expect(getUserFacingErrorMessage(new ApiClientError(503, { code: CLIENT_ERROR_CODES.unreachable }))).toBe(
      ar["error.unreachable"],
    );
    expect(getUserFacingErrorMessage(new ApiClientError(401, { code: CLIENT_ERROR_CODES.sessionEnded }))).toBe(
      ar["error.sessionEnded"],
    );
  });

  it("never shows raw or technical text", () => {
    // Not the API envelope (an HTML error page, a proxy's text): the caller's words, else generic.
    expect(getUserFacingErrorMessage(new ApiClientError(502, "<html>502 Bad Gateway</html>"))).toBe(
      "Something went wrong. Please try again.",
    );
    expect(getUserFacingErrorMessage(new ApiClientError(502, "nginx"), "We couldn’t save your address.")).toBe(
      "We couldn’t save your address.",
    );
    expect(getUserFacingErrorMessage(new ApiClientError(500, { code: "X" }))).toBe(
      "Something went wrong. Please try again.",
    );
    expect(getUserFacingErrorMessage(new Error("Cannot read properties of undefined"))).toBe(
      "Something went wrong. Please try again.",
    );
    expect(getUserFacingErrorMessage(new TypeError("Failed to fetch"), undefined, arabic)).toBe(ar["error.unreachable"]);
  });

  it("knownErrorMessage is null when the failure has no sentence of its own", () => {
    expect(knownErrorMessage(new ApiClientError(502, "Bad gateway"))).toBeNull();
    expect(knownErrorMessage(new ApiClientError(404, { code: "ORDER_NOT_FOUND", message: "We couldn’t find this order." }))).toBe(
      "We couldn’t find this order.",
    );
  });

  it("words a rule the browser checked itself (KeyedError) in the page's language", () => {
    const error = new KeyedError("subs.detail.queueLimit", { limit: 12 });
    expect(error.message).toBe(englishTranslator("subs.detail.queueLimit", { limit: 12 }));
    expect(getUserFacingErrorMessage(error, "fallback", arabic)).toBe(arabic("subs.detail.queueLimit", { limit: 12 }));
    setPageTranslator(arabic);
    expect(knownErrorMessage(error)).toBe(arabic("subs.detail.queueLimit", { limit: 12 }));
    setPageTranslator(englishTranslator);
  });

  it("shows the server's sentence for subscription (SUB_*) codes, in the language the backend worded it", () => {
    // The backend words every SUB_* code per x-storefront-language; the shop shows it as given.
    const disabled = new ApiClientError(404, {
      code: "SUB_FEATURE_DISABLED",
      message: "الاشتراكات غير متاحة في هذا السوق.",
    });
    expect(getUserFacingErrorMessage(disabled, "fallback", arabic)).toBe("الاشتراكات غير متاحة في هذا السوق.");
    const locked = new ApiClientError(
      409,
      { code: "SUB_CYCLE_LOCKED", message: "This month is already charged and can’t change." },
      "req-1",
      { cycleNumber: 2 },
    );
    expect(getUserFacingErrorMessage(locked, "fallback")).toBe("This month is already charged and can’t change.");
  });

  it("never shows developer text for a subscription failure without the API envelope", () => {
    // A proxy page or a stack trace is not the shopper sentence: the caller's words, else generic.
    expect(
      getUserFacingErrorMessage(new ApiClientError(500, "Error: SUB_X at SubscriptionService.charge (svc.ts:12)"), "We couldn’t save your queue."),
    ).toBe("We couldn’t save your queue.");
    expect(getUserFacingErrorMessage(new ApiClientError(409, { code: "SUB_CYCLE_LOCKED" }), undefined, arabic)).toBe(
      ar["error.generic"],
    );
  });
});
