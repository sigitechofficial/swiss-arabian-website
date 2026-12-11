import { apiGet, apiPost } from "@/lib/api/apiClient";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import type { OnsiteLeadPayload, OnsiteLeadResult } from "../design/OnsiteDesignView";
import type { OnsiteEventType, OnsiteMessage, OnsiteTrigger, OnsiteVisitSlot } from "../types";

export type OnsiteContext = {
  path: string;
  locale: string;
  zoneCode: string;
  visitorId: string;
  sessionId: string;
};

function query(context: OnsiteContext): string {
  const params = new URLSearchParams({
    path: context.path,
    locale: context.locale,
    zoneCode: context.zoneCode,
    visitorId: context.visitorId,
  });
  return params.toString();
}

/**
 * Thresholds to watch on this page (the backend leaves out rules that cannot apply here), and the
 * bar this visit already shows, kept on this page in its language (QA-90; null = none, or it was
 * closed or has ended).
 */
export async function fetchOnsitePage(
  context: OnsiteContext,
): Promise<{ triggers: OnsiteTrigger[]; bar: OnsiteMessage | null }> {
  const params = new URLSearchParams(query(context));
  params.set("sessionId", context.sessionId);
  const data = await apiGet<{ triggers?: OnsiteTrigger[]; bar?: OnsiteMessage | null }>(
    `/storefront/onsite/triggers?${params}`,
  );
  return { triggers: data.triggers ?? [], bar: data.bar ?? null };
}

/**
 * "What should I show now?" Returns one message or null. `openSlots`: the places the page already
 * shows a campaign in, which are not offered again (a bar and a popup may share a visit, QA-89).
 */
export async function decideOnsiteMessage(
  context: OnsiteContext,
  trigger: OnsiteTrigger,
  openSlots: OnsiteVisitSlot[] = [],
): Promise<OnsiteMessage | null> {
  const data = await apiPost<{ message: OnsiteMessage | null }>("/storefront/onsite/decide", {
    ...context,
    trigger,
    openSlots,
  });
  return data.message ?? null;
}

/**
 * The campaign behind an admin "preview on site" link, whatever its status. Null when the link is
 * invalid or expired.
 */
export async function fetchOnsitePreview(
  context: Pick<OnsiteContext, "path" | "locale" | "zoneCode">,
  token: string,
): Promise<OnsiteMessage | null> {
  const params = new URLSearchParams({
    token,
    path: context.path,
    locale: context.locale,
    zoneCode: context.zoneCode,
  });
  const data = await apiGet<{ message: OnsiteMessage | null }>(`/storefront/onsite/preview?${params}`);
  return data.message ?? null;
}

/**
 * A readable reason from a failed form send, for the visitor: the server words
 * each problem (email, phone, consent…) in the page's language.
 */
function leadErrorMessage(error: unknown): string {
  return getUserFacingErrorMessage(error);
}

/**
 * Sends a campaign's email form. With `previewToken` (an admin preview link) it is saved as a test
 * entry. Rejects with an Error whose message can be shown to the visitor.
 */
export async function submitOnsiteLead(
  context: OnsiteContext,
  ruleId: string,
  payload: OnsiteLeadPayload,
  previewToken?: string | null,
): Promise<OnsiteLeadResult> {
  try {
    return await apiPost<OnsiteLeadResult>("/storefront/onsite/leads", {
      ...context,
      ruleId,
      ...payload,
      phone: payload.phone || undefined,
      ...(previewToken ? { previewToken } : {}),
    });
  } catch (error) {
    throw new Error(leadErrorMessage(error));
  }
}

/** Visits already reported in this page's life: one report per visit. */
const reportedNoConsent = new Set<string>();

/**
 * Campaigns are on here but the shopper has not allowed marketing, so none can show: counted once
 * per visit for the campaign results ("visitors without marketing consent"). Only the market and
 * the tab's session id are sent (no visitor id); the server keeps a day-scoped hash of it.
 */
export async function reportNoConsentVisit(
  context: Pick<OnsiteContext, "path" | "locale" | "zoneCode" | "sessionId">,
): Promise<void> {
  if (!context.sessionId || !context.zoneCode || reportedNoConsent.has(context.sessionId)) return;
  reportedNoConsent.add(context.sessionId);
  await apiPost("/storefront/onsite/no-consent", {
    path: context.path,
    locale: context.locale,
    zoneCode: context.zoneCode,
    sessionId: context.sessionId,
  });
}

export async function recordOnsiteEvent(
  context: OnsiteContext,
  ruleId: string,
  type: OnsiteEventType,
): Promise<void> {
  await apiPost("/storefront/onsite/events", { ...context, ruleId, type });
}
