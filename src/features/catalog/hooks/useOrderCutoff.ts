"use client";

import { useEffect, useState } from "react";
import type { StorefrontOrderCutoff } from "../types/pdpShipping";
import { minutesToCutoff } from "../utils/orderCutoff";
import type { Translator } from "@/lib/i18n/messages";

/**
 * Whole minutes left to order for same-day dispatch (UAE-G105), counted live on the market clock
 * from the market's own cut-off. Null before the page runs in the browser (the server cannot know
 * when the shopper reads it), after the cut-off, and on a day the cut-off does not hold.
 */
export function useMinutesToCutoff(cutoff: StorefrontOrderCutoff | null | undefined): number | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (!cutoff) return;
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [cutoff]);
  return cutoff && now ? minutesToCutoff(cutoff, now) : null;
}

/** The time left as hours and minutes, for "Order within 2 h 15 min". */
export function cutoffParts(minutes: number): { hours: number; minutes: number } {
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

/** "Order within 2 h 15 min for dispatch today." (UAE-G105): the product page and checkout say it alike. */
export function orderCutoffText(minutesLeft: number, t: Translator): string {
  const { hours, minutes } = cutoffParts(minutesLeft);
  const time = !hours
    ? t("pdp.shipping.cutoffMinutes", { minutes: String(minutes) })
    : !minutes
      ? t("pdp.shipping.cutoffHours", { hours: String(hours) })
      : t("pdp.shipping.cutoffHoursMinutes", { hours: String(hours), minutes: String(minutes) });
  return t("pdp.shipping.cutoff", { time });
}
