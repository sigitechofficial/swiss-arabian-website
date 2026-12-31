import { describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import { ApiClientError } from "@/lib/api/apiError";
import { createTranslator } from "@/lib/i18n/messages";
import { checkoutErrorMessage, checkoutIssueMessage, checkoutWarningMessages } from "./checkoutIssues";

const arabic = createTranslator("ar", ar);

describe("checkoutErrorMessage", () => {
  it("shows the server's wording of the refusal (already in the page's language)", () => {
    const error = new ApiClientError(409, {
      code: "ORDER_GIFT_OUT_OF_STOCK",
      message: "نفدت هديتك المجانية للتو. عد إلى حقيبتك لاختيار هدية أخرى.",
    });
    expect(checkoutErrorMessage(error)).toBe("نفدت هديتك المجانية للتو. عد إلى حقيبتك لاختيار هدية أخرى.");
  });

  it("uses the caller's words when the server sent no sentence", () => {
    expect(checkoutErrorMessage(new ApiClientError(502, "<html/>"), "We couldn’t start checkout.")).toBe(
      "We couldn’t start checkout.",
    );
  });
});

describe("checkoutIssueMessage", () => {
  it("says which field is missing, not only that the address is incomplete (ST-06)", () => {
    for (const code of [
      "CHECKOUT_EMAIL_REQUIRED",
      "CHECKOUT_PHONE_REQUIRED",
      "CHECKOUT_COMPANY_REQUIRED",
      "CHECKOUT_ADDRESS_LINE2_REQUIRED",
      "CHECKOUT_POSTAL_CODE_REQUIRED",
      "CHECKOUT_ADDRESS_STREET_REQUIRED",
      "CHECKOUT_ADDRESS_CITY_REQUIRED",
      "CHECKOUT_PAYMENT_METHOD_NEEDS_EMAIL",
    ] as const) {
      expect(
        checkoutIssueMessage([{ issueType: "ADDRESS_INVALID", severity: "ERROR", code, message: "raw" }] as never, arabic),
      ).toBe(ar[`checkout.issue.${code}`]);
    }
  });

  it("words the blocking issue in the page's language", () => {
    expect(
      checkoutIssueMessage([{ issueType: "ADDRESS_INVALID", severity: "ERROR", message: "raw" }] as never, arabic),
    ).toBe(ar["checkout.issue.ADDRESS_INVALID"]);
  });

  it("words checkout-question issues by their code", () => {
    const issue = (code: string) =>
      [{ issueType: "CHECKOUT_QUESTION", severity: "ERROR", code, message: "raw", fieldPath: "answers.nationality" }] as never;
    expect(checkoutIssueMessage(issue("CHECKOUT_ANSWER_REQUIRED"))).toBe("Please answer all required questions.");
    expect(checkoutIssueMessage(issue("CHECKOUT_ANSWER_INVALID"))).toBe(
      "One of your answers is not valid. Please check it.",
    );
  });

  it("an issue the shop does not word reads as the general sentence, never its raw text", () => {
    expect(checkoutIssueMessage([{ issueType: "UNKNOWN", severity: "ERROR", message: "raw" }] as never)).toBe(
      "Some details need attention before we can place your order.",
    );
  });
});

describe("checkoutWarningMessages", () => {
  it("shows shopper warnings and hides internal back-office notices", () => {
    expect(
      checkoutWarningMessages([
        { issueType: "ITEM_PRICE_CHANGED", severity: "WARNING", message: "raw" },
        {
          issueType: "CUSTOMER_D365_MAPPING_MISSING",
          severity: "WARNING",
          message: "Customer D365 mapping is missing; order posting may require manual review later",
        },
      ] as never),
    ).toEqual(["Prices have been updated since you added these items."]);
  });
});

describe("a line left out of the order (821, 828)", () => {
  const leftOut = { issueType: "INSUFFICIENT_INVENTORY", severity: "WARNING", code: "ITEM_LEFT_OUT", message: "raw", sku: "A1" };

  it("is told by name from the bag, not as a general sentence here", () => {
    expect(checkoutWarningMessages([leftOut] as never)).toEqual([]);
  });

  it("never stands in for what really stops the order", () => {
    const stops = { issueType: "ADDRESS_INVALID", severity: null, message: "raw" };
    expect(checkoutIssueMessage([leftOut, stops] as never, arabic)).toBe(ar["checkout.issue.ADDRESS_INVALID"]);
  });
});
