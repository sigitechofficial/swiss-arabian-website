/**
 * A possible date of birth (UAE-G658/G659), the same rule the server applies: a real calendar
 * day, not in the future, 13 to 120 years old. The server decides; this only spares a round trip.
 */
export const DATE_OF_BIRTH_MIN_AGE = 13;
export const DATE_OF_BIRTH_MAX_AGE = 120;

export type DateOfBirthProblem = "REQUIRED" | "NOT_A_DATE" | "IN_FUTURE" | "TOO_YOUNG" | "TOO_OLD";

/** YYYY-MM-DD of a local date. */
function dayOf(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function yearsBefore(today: string, years: number): string {
  const [y, m, d] = today.split("-").map(Number);
  // 29 February in a year without one: the day after, as the server counts it.
  const shifted = new Date(Date.UTC(y - years, m - 1, d));
  return shifted.toISOString().slice(0, 10);
}

export function dateOfBirthProblem(value: string, now: Date = new Date()): DateOfBirthProblem | null {
  const day = value.trim();
  if (!day) return "REQUIRED";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return "NOT_A_DATE";
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const parsed = new Date(Date.UTC(y, m - 1, d));
  if (parsed.getUTCFullYear() !== y || parsed.getUTCMonth() !== m - 1 || parsed.getUTCDate() !== d) {
    return "NOT_A_DATE";
  }
  const today = dayOf(now);
  if (day > today) return "IN_FUTURE";
  if (day > yearsBefore(today, DATE_OF_BIRTH_MIN_AGE)) return "TOO_YOUNG";
  if (day < yearsBefore(today, DATE_OF_BIRTH_MAX_AGE)) return "TOO_OLD";
  return null;
}

/** The latest day a date of birth may be (for the date picker's `max`). */
export function latestDateOfBirth(now: Date = new Date()): string {
  return yearsBefore(dayOf(now), DATE_OF_BIRTH_MIN_AGE);
}

/**
 * A date of birth for display ("12 May 1990" in English). It is a calendar day, so it is read in
 * UTC: no time zone may move it to the day before.
 */
export function formatDateOfBirth(day: string, intlLocaleTag: string): string {
  const date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString(intlLocaleTag, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
