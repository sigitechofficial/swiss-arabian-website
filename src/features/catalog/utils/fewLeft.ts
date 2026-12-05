/**
 * The backend's "Only N left" count (inventorySummary.fewLeft, UAE-G103), or undefined. The backend
 * sets it only from the market's exact stock at or under the market's own number; the website never
 * works one out from availableQty.
 */
export function readFewLeft(summary: { fewLeft?: number | null } | null | undefined): number | undefined {
  const n = summary?.fewLeft;
  return typeof n === "number" && Number.isInteger(n) && n > 0 ? n : undefined;
}
