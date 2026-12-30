import { intlLocale } from "@/lib/i18n/locales";
import type { Translator } from "@/lib/i18n/messages";
import { marketClock, type MarketCutoff } from "./marketClock";

/**
 * Days on which no order leaves (admin Settings → Shipping rules, ST-16). An order placed then
 * leaves on the next open day, so its delivery days start there. The same rule as the server's
 * (`closed-days.core.ts`), which uses it at checkout; the product page counts here because its
 * answer is kept for a while. Without closed days nothing changes.
 */
export type ClosedDays = {
  /** ISO weekdays (1 = Monday). */
  weekdays: number[];
  /** Days on the market clock ("2027-03-19"), both included. */
  dates: Array<{ from: string; to: string }>;
  /** The market clock (IANA). */
  timeZone: string;
};

export type ClosedDaysWait = {
  /** Days to add to the delivery time of an order placed now. */
  extraDays: number;
  /** The day it leaves, when it has to wait; else null. */
  leavesOn: string | null;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** More than any run of closed days the admin can save. */
const SEARCH_DAYS = 400;
const NO_WAIT: ClosedDaysWait = { extraDays: 0, leavesOn: null };

/** `closedDays` from the API; null when there is none (or an older backend sends none). */
export function parseClosedDays(raw: unknown): ClosedDays | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const timeZone = typeof row.timeZone === "string" ? row.timeZone.trim() : "";
  const weekdays = Array.isArray(row.weekdays)
    ? row.weekdays.filter((day): day is number => Number.isInteger(day) && day >= 1 && day <= 7)
    : [];
  const dates = Array.isArray(row.dates)
    ? row.dates.filter(
        (date): date is { from: string; to: string } =>
          typeof date?.from === "string" && typeof date?.to === "string" && DAY.test(date.from) && DAY.test(date.to),
      )
    : [];
  return timeZone && (weekdays.length || dates.length) ? { weekdays, dates, timeZone } : null;
}

const addDays = (day: string, count: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);

export function isClosedDay(closed: ClosedDays, day: string): boolean {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay() || 7;
  return closed.weekdays.includes(weekday) || closed.dates.some(({ from, to }) => from <= day && day <= to);
}

/** The wait of an order that would leave on `day`. */
function waitFrom(closed: ClosedDays, day: string): ClosedDaysWait {
  for (let extraDays = 0; extraDays < SEARCH_DAYS; extraDays += 1) {
    const leavesOn = addDays(day, extraDays);
    if (!isClosedDay(closed, leavesOn)) return extraDays ? { extraDays, leavesOn } : NO_WAIT;
  }
  return NO_WAIT;
}

/**
 * What closed days do to an order placed now. After today's last time to order it would leave
 * tomorrow, so tomorrow is the day that counts.
 */
export function closedDaysWait(
  closed: ClosedDays | null | undefined,
  now: Date,
  cutoff: MarketCutoff | null | undefined = null,
): ClosedDaysWait {
  const clock = closed ? marketClock(now, closed.timeZone) : null;
  if (!closed || !clock) return NO_WAIT;
  return waitFrom(closed, !isClosedDay(closed, clock.day) && isPast(cutoff, now) ? addDays(clock.day, 1) : clock.day);
}

/** The waits of an order placed today before and after the last time to order. */
export function waitsAroundCutoff(closed: ClosedDays | null, now: Date): { before: number; after: number } {
  const clock = closed ? marketClock(now, closed.timeZone) : null;
  if (!closed || !clock) return { before: 0, after: 0 };
  const before = waitFrom(closed, clock.day).extraDays;
  // On a closed day the time of the order makes no difference: it waits for the next open day anyway.
  return { before, after: before || waitFrom(closed, addDays(clock.day, 1)).extraDays };
}

function isPast(cutoff: MarketCutoff | null | undefined, now: Date): boolean {
  const clock = cutoff ? marketClock(now, cutoff.timeZone) : null;
  if (!cutoff || !clock) return false;
  if (cutoff.weekdays.length && !cutoff.weekdays.includes(clock.weekday)) return false;
  const [hours, minutes] = cutoff.time.split(":").map(Number);
  return clock.minutes >= hours * 60 + minutes;
}

/** "Orders leave on Sunday, 3 January": only while an order has to wait for closed days. */
export function leavesOnText(leavesOn: unknown, t: Translator, locale: string): string | null {
  if (typeof leavesOn !== "string" || !DAY.test(leavesOn)) return null;
  const date = new Date(`${leavesOn}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  const day = new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    numberingSystem: "latn",
  }).format(date);
  return t("checkout.delivery.leavesOn", { day });
}
