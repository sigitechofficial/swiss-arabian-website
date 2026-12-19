"use client";

import { useEffect, useState } from "react";

/** How long a chosen way to pay may take to show its form before the shopper is offered a retry. */
export const PAYMENT_FORM_WAIT_LIMIT_MS = 12_000;

/**
 * True once the wait named `waitKey` has lasted `limitMs`; null = nothing waits. A new key (another
 * method, or a Try again round) starts its own count. A form that never came (the server not taking
 * the choice, a provider that never answered) showed "Loading…" for good (QA-55; Sapil had no limit
 * at all until 2026-12-19). Shared by both brands' payment panels.
 */
export function usePaymentFormWait(waitKey: string | null, limitMs: number = PAYMENT_FORM_WAIT_LIMIT_MS): boolean {
  const [lateKey, setLateKey] = useState<string | null>(null);
  useEffect(() => {
    if (!waitKey) return;
    const timer = window.setTimeout(() => setLateKey(waitKey), limitMs);
    return () => window.clearTimeout(timer);
  }, [waitKey, limitMs]);
  return waitKey !== null && lateKey === waitKey;
}
