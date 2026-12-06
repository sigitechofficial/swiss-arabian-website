import type { AfterSalesKind } from "../types/afterSales";
import type { FlowDraft } from "./afterSalesFlow";

/**
 * The guided return / exchange in progress, kept for this browser tab so a
 * reload or a dropped connection does not lose it. Per order; cleared once the
 * request is sent. Session storage only: nothing outlives the tab.
 */
export type SavedFlow = {
  draft: FlowDraft;
  stepIndex: number;
  /**
   * The id the request was last sent with, and the draft it was sent for (UAE-G379). A send that
   * got no answer (timeout, reload) is sent again with the same id, so the backend returns the first
   * request instead of creating a second one. A changed draft gets a new id.
   */
  sent?: SentRequestKey;
};

export type SentRequestKey = { key: string; draft: string };

const key = (orderRef: string) => `sa_after_sales_flow_${orderRef}`;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

const isKind = (value: unknown): value is AfterSalesKind => value === "return" || value === "exchange";

const isNumberRecord = (value: unknown): value is Record<string, number> =>
  Boolean(value) && typeof value === "object" && Object.values(value as object).every((v) => typeof v === "number");

const isStringRecord = (value: unknown): value is Record<string, string> =>
  Boolean(value) && typeof value === "object" && Object.values(value as object).every((v) => typeof v === "string");

/** A saved flow, or null when none (or it does not look like one). */
const isSentKey = (value: unknown): value is SentRequestKey =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as SentRequestKey).key === "string" &&
  typeof (value as SentRequestKey).draft === "string";

/** The id to send this draft with: the one it was sent with before, else a new one. */
export function requestKeyFor(draft: FlowDraft, previous: SentRequestKey | undefined): SentRequestKey {
  const content = JSON.stringify(draft);
  return previous && previous.draft === content ? previous : { key: crypto.randomUUID(), draft: content };
}

export function readSavedFlow(orderRef: string): SavedFlow | null {
  const raw = storage()?.getItem(key(orderRef));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { draft?: Partial<FlowDraft>; stepIndex?: unknown; sent?: unknown };
    const d = parsed.draft;
    if (!d || !isKind(d.kind) || !isNumberRecord(d.quantities) || !isStringRecord(d.replacements)) return null;
    return {
      draft: {
        kind: d.kind,
        quantities: d.quantities,
        reasonCode: typeof d.reasonCode === "string" ? d.reasonCode : null,
        reasonText: typeof d.reasonText === "string" ? d.reasonText : "",
        replacements: d.replacements,
        note: typeof d.note === "string" ? d.note : "",
      },
      stepIndex: typeof parsed.stepIndex === "number" && parsed.stepIndex >= 0 ? Math.floor(parsed.stepIndex) : 0,
      sent: isSentKey(parsed.sent) ? parsed.sent : undefined,
    };
  } catch {
    return null;
  }
}

export function saveFlow(orderRef: string, saved: SavedFlow): void {
  try {
    storage()?.setItem(key(orderRef), JSON.stringify(saved));
  } catch {
    // Full or blocked storage: the flow still works, it just won't survive a reload.
  }
}

export function clearSavedFlow(orderRef: string): void {
  try {
    storage()?.removeItem(key(orderRef));
  } catch {
    // nothing to clear
  }
}
