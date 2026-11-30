import { ApiClientError } from "@/lib/api/apiError";

/**
 * Subscription failures the website acts on by code. Their facts (the
 * contract's `details`) arrive in the error envelope's `data`
 * (`ApiClientError.data`). Wording: `SUB_*` sentences come from the server,
 * already in the page's language; these helpers only decide what to do.
 */
export const SUBSCRIPTION_FEATURE_DISABLED = "SUB_FEATURE_DISABLED";
export const STOREFRONT_MARKET_MISMATCH = "STOREFRONT_MARKET_MISMATCH";
export const SUB_PENDING_SIGNUP_EXISTS = "SUB_PENDING_SIGNUP_EXISTS";
export const SUB_PENDING_SIGNUP_LIMIT = "SUB_PENDING_SIGNUP_LIMIT";
export const SUB_CYCLE_LOCKED = "SUB_CYCLE_LOCKED";
export const PAYMENT_INSTRUMENT_IN_USE = "PAYMENT_INSTRUMENT_IN_USE";

function codeOf(error: unknown): string | null {
  return error instanceof ApiClientError ? error.code ?? null : null;
}

function factsOf(error: unknown): Record<string, unknown> {
  if (!(error instanceof ApiClientError)) return {};
  const data = error.data;
  return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** New sign-ups are switched off for this market (brand/market setting). */
export function isSubscriptionFeatureDisabled(error: unknown): boolean {
  return codeOf(error) === SUBSCRIPTION_FEATURE_DISABLED;
}

/** The request named another market than the one this address serves. */
export function marketMismatch(error: unknown): { requestedZoneCode: string | null; servedZoneCode: string | null } | null {
  if (codeOf(error) !== STOREFRONT_MARKET_MISMATCH) return null;
  const facts = factsOf(error);
  return { requestedZoneCode: text(facts.requestedZoneCode), servedZoneCode: text(facts.servedZoneCode) };
}

/** The shopper already has an unpaid sign-up for this plan: continue that one. */
export function pendingSignup(error: unknown): { subscriptionId: string; planCode: string } | null {
  if (codeOf(error) !== SUB_PENDING_SIGNUP_EXISTS) return null;
  const facts = factsOf(error);
  const subscriptionId = text(facts.subscriptionId);
  const planCode = text(facts.planCode);
  return subscriptionId && planCode ? { subscriptionId, planCode } : null;
}

/**
 * U119: an older unpaid sign-up for another plan could not be replaced (its payment went through or
 * is in flight): which one, so the page can link to it. Null for any other failure.
 */
export function openSignupLimit(
  error: unknown,
): { subscriptionId: string; planCode: string; planName: string | null; expiresAt: string | null } | null {
  if (codeOf(error) !== SUB_PENDING_SIGNUP_LIMIT) return null;
  const open = factsOf(error).openSignup;
  if (!open || typeof open !== "object") return null;
  const row = open as Record<string, unknown>;
  const subscriptionId = text(row.subscriptionId);
  const planCode = text(row.planCode);
  return subscriptionId && planCode
    ? { subscriptionId, planCode, planName: text(row.planName), expiresAt: text(row.expiresAt) }
    : null;
}

/**
 * The key terms shown are missing or out of date (decision 7): the page reads the market's current
 * disclosure again so the shopper sees it before trying again.
 */
export function disclosureOutdated(error: unknown): boolean {
  const code = codeOf(error);
  return code === "SUB_DISCLOSURE_REQUIRED" || code === "SUB_DISCLOSURE_STALE";
}

/** D53: the plan's price changed after it was shown; the page reloads it before asking again. */
export function planPriceChanged(error: unknown): boolean {
  return codeOf(error) === "SUB_PLAN_PRICE_CHANGED";
}

/** A queue edit touched a month that is already charged, paid or skipped. */
export function lockedCycle(error: unknown): number | null {
  if (codeOf(error) !== SUB_CYCLE_LOCKED) return null;
  const value = Number(factsOf(error).cycleNumber);
  return Number.isInteger(value) && value > 0 ? value : null;
}

/** A saved card a subscription still charges: replace it on the subscription first. */
export function instrumentInUse(error: unknown): string[] | null {
  if (codeOf(error) !== PAYMENT_INSTRUMENT_IN_USE) return null;
  const ids = factsOf(error).subscriptionIds;
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string" && id.trim() !== "") : [];
}
