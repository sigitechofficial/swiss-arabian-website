import type { Translator } from "@/lib/i18n/messages";
import { STORE_DAYS, dayName, formatTime } from "@/features/stores/utils/openingHours";
import type { PickupPointHours, PickupPointView } from "../types/pickupPoint";

/**
 * "First, next": each part keeps its own direction on a right-to-left page (codes and streets are often English). An
 * Arabic address is itself a list with Arabic commas ("Al Ain - Dubai Rd، ند الشبا"): each of its places is a part.
 */
export function pickupPointList(parts: readonly (string | null | undefined)[], t: Translator): string {
  const places = parts.flatMap((part) => part?.split(/\s*،\s*/) ?? []).filter(Boolean);
  return places.reduce((first, next) => (first ? t("checkout.pickup.list", { first, next }) : next), "");
}

/** Where a point is, in one line: shop, street, city. The point's own code is its title. */
export function pickupPointPlace(point: PickupPointView, t: Translator): string {
  return pickupPointList([point.host, point.address, point.city], t);
}

/** The point with its code, for an order's delivery line. */
export function pickupPointLine(point: PickupPointView, t: Translator): string {
  return pickupPointList([point.name, point.host, point.address, point.city], t);
}

/** The point's code and what stands there: a locker, or a counter in a shop. */
export function pickupPointKind(point: PickupPointView, t: Translator): string | null {
  return point.kind ? t(point.kind === "LOCKER" ? "checkout.pickup.kind.LOCKER" : "checkout.pickup.kind.COUNTER") : null;
}

/** One day's hours in words; null when the courier gives none for it. */
function dayHours(day: PickupPointHours, t: Translator, locale: string): string | null {
  if (day.closed) return t("checkout.pickup.closed");
  if (day.allDay) return t("checkout.pickup.openAllDay");
  if (!day.periods.length) return null;
  return pickupPointList(
    day.periods.map(({ from, to }) => t("checkout.pickup.period", { from: formatTime(from, locale), to: formatTime(to, locale) })),
    t,
  );
}

/** Today's opening hours in words; null when the courier gives none for the day. */
export function pickupHoursToday(hours: readonly PickupPointHours[], t: Translator, locale: string, now = new Date()): string | null {
  const today = hours.find((day) => day.weekday === (now.getDay() || 7));
  if (!today) return null;
  if (today.closed) return t("checkout.pickup.closedToday");
  const text = dayHours(today, t, locale);
  return text && !today.allDay ? t("checkout.pickup.openToday", { hours: text }) : text;
}

/** The week's hours, Monday first; empty when every day is the same as today's line says. */
export function pickupWeek(hours: readonly PickupPointHours[], t: Translator, locale: string): { day: string; hours: string }[] {
  if (hours.length === 7 && hours.every((day) => day.allDay)) return [];
  return [...hours]
    .sort((a, b) => a.weekday - b.weekday)
    .flatMap((day) => {
      const code = STORE_DAYS[day.weekday - 1];
      const text = dayHours(day, t, locale);
      return code && text ? [{ day: dayName(code, locale), hours: text }] : [];
    });
}
