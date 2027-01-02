import { ApiClientError } from "@/lib/api/apiError";
import { formatMoney } from "@/lib/format/money";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import type { Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { betterOfferMessage } from "./conflictNotes";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

/**
 * The facts behind a refused code. This API sends them in the response's `data` (the exception
 * context); older shapes used the error's `context` / `details`. `data` wins on a clash.
 */
export function couponErrorContext(error: unknown): Record<string, unknown> {
  if (!(error instanceof ApiClientError)) return {};
  return {
    ...(asRecord(error.context) ?? {}),
    ...(asRecord(error.details) ?? {}),
    ...(asRecord(error.data) ?? {}),
  };
}

/**
 * The code needs a bigger bag: the shop says by how much (the server's facts). "Spend AED 75.00
 * more" from the amount still missing; with only the minimum, the minimum itself (gap 78).
 */
function spendMoreMessage(error: ApiClientError, currency: string | null, t: Translator): string | null {
  if (error.code !== "COUPON_NOT_APPLICABLE_MIN_ORDER") return null;
  const ctx = couponErrorContext(error);
  const pick = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const remaining = pick(ctx.remainingAmount);
  if (remaining) return t("error.coupon.spendMore", { amount: formatMoney(Number(remaining), currency) });
  const minimum = pick(ctx.minOrderAmount);
  return minimum ? t("error.coupon.minOrder", { amount: formatMoney(Number(minimum), currency) }) : null;
}

/** A refused offer code, as the shopper reads it. */
export function couponErrorMessage(
  error: unknown,
  currency: string | null,
  t: Translator = pageTranslator(),
): string {
  if (error instanceof ApiClientError) {
    // Another offer saves more: name it and both savings when the server says them (contract C4).
    const better = betterOfferMessage(couponErrorContext(error), currency, t);
    if (better) return better;
    const spendMore = spendMoreMessage(error, currency, t);
    if (spendMore) return spendMore;
  }
  return getUserFacingErrorMessage(error, t("error.coupon.apply"), t);
}

/**
 * A refusal the bag can change: a minimum not reached yet, or another offer saving more.
 * Unknown, expired, used-up or sign-in codes are not tried again.
 */
export function bagCanChange(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) return false;
  const code = error.code ?? "";
  if (!code.startsWith("COUPON_NOT_APPLICABLE") && code !== "PROMOTION_CONFLICT") return false;
  return !/(?:PAYMENT_METHOD_REQUIRED|LOYALTY_TIER_MISMATCH|BRAND_ZONE_MISMATCH)$/.test(code);
}
