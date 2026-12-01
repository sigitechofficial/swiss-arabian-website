import { describe, expect, it } from "vitest";
import { cardFailureNotice } from "./cardFailure";

describe("cardFailureNotice (U110: payment failures as a toast in our own words)", () => {
  it("adds nothing for field errors the card form marks itself", () => {
    expect(cardFailureNotice({ type: "validation_error", code: "incomplete_number" }, "payment")).toBeNull();
    expect(cardFailureNotice(null, "payment")).toBeNull();
  });

  it("a failed bank check: toast and a line by the button, worded for the purpose", () => {
    expect(
      cardFailureNotice({ type: "invalid_request_error", code: "payment_intent_authentication_failure" }, "payment"),
    ).toEqual({ message: "subs.payFail.authentication", inline: true });
    expect(
      cardFailureNotice({ type: "invalid_request_error", code: "setup_intent_authentication_failure" }, "cardSave"),
    ).toEqual({ message: "subs.cardFail.authentication", inline: true });
  });

  it("declines: toast only, since the card field already shows the reason (U95)", () => {
    expect(cardFailureNotice({ type: "card_error", code: "card_declined", decline_code: "insufficient_funds" }, "payment"))
      .toEqual({ message: "subs.payFail.insufficientFunds", inline: false });
    expect(cardFailureNotice({ type: "card_error", code: "card_declined", decline_code: "insufficient_funds" }, "cardSave"))
      .toEqual({ message: "subs.cardFail.declined", inline: false });
    expect(cardFailureNotice({ type: "card_error", code: "expired_card" }, "payment"))
      .toEqual({ message: "subs.payFail.expiredCard", inline: false });
    expect(cardFailureNotice({ type: "card_error", code: "incorrect_cvc" }, "cardSave"))
      .toEqual({ message: "subs.payFail.incorrectCvc", inline: false });
    expect(cardFailureNotice({ type: "card_error", code: "card_declined", decline_code: "generic_decline" }, "payment"))
      .toEqual({ message: "subs.payFail.declined", inline: false });
  });

  it("provider or connection failures: toast and a line, nothing taken", () => {
    expect(cardFailureNotice({ type: "api_error" }, "payment")).toEqual({ message: "subs.payFail.generic", inline: true });
    expect(cardFailureNotice({ type: "api_connection_error" }, "cardSave")).toEqual({ message: "subs.cardFail.generic", inline: true });
  });
});
