import { isClosedDay, type ClosedDays } from "@/lib/format/closedDays";
import { marketClock } from "@/lib/format/marketClock";
import type { StorefrontOrderCutoff } from "../types/pdpShipping";

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** `shippingPromise.orderCutoff` from the API, or null when it is missing or not readable. No order leaves on a closed day. */
export function parseOrderCutoff(raw: unknown, closed: ClosedDays | null = null): StorefrontOrderCutoff | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const time = typeof row.time === "string" ? row.time.trim() : "";
  const timeZone = typeof row.timeZone === "string" ? row.timeZone.trim() : "";
  if (!TIME.test(time) || !timeZone) return null;
  const weekdays = Array.isArray(row.weekdays)
    ? row.weekdays.filter((day): day is number => Number.isInteger(day) && day >= 1 && day <= 7)
    : [];
  return { time, weekdays, timeZone, ...(closed ? { closed } : {}) };
}

/**
 * Whole minutes left to order for same-day dispatch (UAE-G105): only on a cut-off day of the market,
 * before the cut-off on the market clock. Null otherwise (after the cut-off, on a day it does not
 * hold, on a closed day, or with a clock the browser cannot read): the shop then says nothing, never a made-up time.
 */
export function minutesToCutoff(cutoff: StorefrontOrderCutoff, now: Date): number | null {
  const match = TIME.exec(cutoff.time);
  const clock = marketClock(now, cutoff.timeZone);
  if (!match || !clock) return null;
  if (cutoff.weekdays.length && !cutoff.weekdays.includes(clock.weekday)) return null;
  if (cutoff.closed && isClosedDay(cutoff.closed, clock.day)) return null;
  const left = Number(match[1]) * 60 + Number(match[2]) - clock.minutes;
  return left > 0 ? left : null;
}
