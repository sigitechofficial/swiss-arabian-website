import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import type { CheckoutValidationIssue } from "../types/checkout";

/**
 * Checkout validation issues (`issueType`, then `code`) the shop words for
 * shoppers: `checkout.issue.<TYPE>` in the message files. Guide §4.8 types
 * first, then codes the reference observed live. Anything else is internal.
 */
const ISSUE_TYPES = new Set([
  "ITEM_NOT_SELLABLE",
  "ITEM_PRICE_MISSING",
  "ITEM_INSUFFICIENT_INVENTORY",
  "ITEM_PRICE_CHANGED",
  "ADDRESS_MISSING",
  "DELIVERY_METHOD_MISSING",
  "PAYMENT_METHOD_MISSING",
  "PRICE_MISSING",
  "PRODUCT_NOT_SELLABLE",
  "PRODUCT_NOT_VISIBLE",
  "INSUFFICIENT_INVENTORY",
  "INVENTORY_MISSING",
  "VARIANT_INACTIVE",
  "CURRENCY_MISMATCH",
  "ADDRESS_INVALID",
  "PAYMENT_METHOD_UNAVAILABLE",
  "DELIVERY_METHOD_UNAVAILABLE",
  "MANUAL_REVIEW_REQUIRED",
  // A bag line above the market's per-line limit (UAE-G461).
  "LINE_QUANTITY_LIMIT",
  // Checkout questions (issueType CHECKOUT_QUESTION): worded by code, since the
  // shopper needs to know whether an answer is missing or not valid.
  "CHECKOUT_ANSWER_REQUIRED",
  "CHECKOUT_ANSWER_INVALID",
]);

/**
 * What the market's checkout settings and shipping rules ask for: the backend files them under broad
 * types, and the code says what is wrong, so these are worded by code first.
 */
const FIELD_CODES = new Set([
  "CHECKOUT_EMAIL_REQUIRED",
  "CHECKOUT_PHONE_REQUIRED",
  "CHECKOUT_COMPANY_REQUIRED",
  "CHECKOUT_ADDRESS_LINE2_REQUIRED",
  "CHECKOUT_POSTAL_CODE_REQUIRED",
  "CHECKOUT_ADDRESS_STREET_REQUIRED",
  "CHECKOUT_ADDRESS_CITY_REQUIRED",
  "CHECKOUT_PICKUP_POINT_REQUIRED",
  "CHECKOUT_PICKUP_POINT_UNAVAILABLE",
  "CHECKOUT_PAYMENT_METHOD_NEEDS_EMAIL",
  "CHECKOUT_ORDER_TOO_SMALL",
  "CHECKOUT_ORDER_TOO_LARGE",
  "CHECKOUT_PLACE_NOT_SERVED",
]);

/** A line left out of the order is told by name and reason from the bag itself (`BagLineNotices`), never here. */
function isLeftOut(issue: CheckoutValidationIssue): boolean {
  return issue.code === "ITEM_LEFT_OUT";
}

function isError(issue: CheckoutValidationIssue): boolean {
  return (issue.severity ?? "").toUpperCase() === "ERROR";
}

function issueKey(issue: CheckoutValidationIssue): MessageKey | null {
  if (issue.code && FIELD_CODES.has(issue.code)) return `checkout.issue.${issue.code}` as MessageKey;
  const type = [issue.issueType, issue.code].find((value) => value && ISSUE_TYPES.has(value));
  return type ? (`checkout.issue.${type}` as MessageKey) : null;
}

function issueCopy(issue: CheckoutValidationIssue, t: Translator): string {
  const key = issueKey(issue);
  return key ? t(key) : t("checkout.err.blocked");
}

/** The one message to show when validation blocks placement. */
export function checkoutIssueMessage(
  issues: CheckoutValidationIssue[] | undefined,
  t: Translator = pageTranslator(),
): string {
  const list = (issues ?? []).filter((issue) => !isLeftOut(issue));
  const blocking = list.find(isError) ?? list[0];
  return blocking ? issueCopy(blocking, t) : t("checkout.err.blocked");
}

/** Non-blocking notices (e.g. price changed) — shown, but checkout proceeds. */
export function checkoutWarningMessages(
  issues: CheckoutValidationIssue[] | undefined,
  t: Translator = pageTranslator(),
): string[] {
  // Only warnings written for shoppers. Internal notices (e.g. the D365
  // customer mapping, which only affects back-office posting) never show.
  const warnings = (issues ?? []).filter(
    (i) => (i.severity ?? "").toUpperCase() === "WARNING" && !isLeftOut(i) && issueKey(i) !== null,
  );
  return [...new Set(warnings.map((issue) => issueCopy(issue, t)))];
}

/** A failed checkout call, as the shopper reads it (the shop's one error rule). */
export function checkoutErrorMessage(error: unknown, fallback?: string | null): string {
  return getUserFacingErrorMessage(error, fallback);
}
