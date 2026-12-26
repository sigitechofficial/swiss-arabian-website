export type CardRatingValue = { average: number; count: number };

/** A product answer's `rating` ({ average, count }); null when it has none or is not in that shape. */
export function readCardRating(raw: unknown): CardRatingValue | null {
  if (!raw || typeof raw !== "object") return null;
  const { average, count } = raw as Record<string, unknown>;
  return typeof average === "number" && typeof count === "number" && count > 0 ? { average, count } : null;
}
