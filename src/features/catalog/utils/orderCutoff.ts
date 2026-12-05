import type { StorefrontOrderCutoff } from "../types/pdpShipping";

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** `shippingPromise.orderCutoff` from the API, or null when it is missing or not readable. */
export function parseOrderCutoff(raw: unknown): StorefrontOrderCutoff | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const time = typeof row.time === "string" ? row.time.trim() : "";
  const timeZone = typeof row.timeZone === "string" ? row.timeZone.trim() : "";
  if (!TIME.test(time) || !timeZone) return null;
  const weekdays = Array.isArray(row.weekdays)
    ? row.weekdays.filter((day): day is number => Number.isInteger(day) && day >= 1 && day <= 7)
    : [];
  return { time, weekdays, timeZone };
}

/** The market clock now: ISO weekday and minutes since midnight. Null when the clock is unknown. */
function marketClock(now: Date, timeZone: string): { weekday: number; minutes: number } | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    const weekday = WEEKDAYS[part("weekday")];
    const hours = Number(part("hour"));
    const minutes = Number(part("minute"));
    if (!weekday || !Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
    return { weekday, minutes: hours * 60 + minutes };
  } catch {
    return null;
  }
}

/**
 * Whole minutes left to order for same-day dispatch (UAE-G105): only on a cut-off day of the market,
 * before the cut-off on the market clock. Null otherwise (after the cut-off, on a day it does not
 * hold, or with a clock the browser cannot read): the shop then says nothing, never a made-up time.
 */
export function minutesToCutoff(cutoff: StorefrontOrderCutoff, now: Date): number | null {
  const match = TIME.exec(cutoff.time);
  const clock = marketClock(now, cutoff.timeZone);
  if (!match || !clock) return null;
  if (cutoff.weekdays.length && !cutoff.weekdays.includes(clock.weekday)) return null;
  const left = Number(match[1]) * 60 + Number(match[2]) - clock.minutes;
  return left > 0 ? left : null;
}
