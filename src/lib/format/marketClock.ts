const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** A last time to order for the same day, on the market clock. */
export type MarketCutoff = {
  /** "14:00", 24-hour. */
  time: string;
  /** ISO weekdays (1 = Monday) it holds; empty = every day. */
  weekdays: number[];
  /** The market clock (IANA). */
  timeZone: string;
};

/** The market clock at a moment: its day, ISO weekday and minutes since midnight. Null when the clock is unknown. */
export function marketClock(now: Date, timeZone: string): { day: string; weekday: number; minutes: number } | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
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
    return { day: `${part("year")}-${part("month")}-${part("day")}`, weekday, minutes: hours * 60 + minutes };
  } catch {
    return null;
  }
}
