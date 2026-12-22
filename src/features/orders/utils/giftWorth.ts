/** An order line as the gift's worth reads it. */
export type GiftWorthLine = {
  isGift?: boolean;
  cancelled?: boolean;
  unitPrice?: string | null;
  quantity?: string | null;
};

/**
 * What a free gift is worth: its line's normal price, frozen when the order was placed (the line is
 * discounted in full, so nothing is paid for it). Null for other lines and when the price is unknown.
 */
export function giftLineWorth(line: GiftWorthLine): number | null {
  if (!line.isGift) return null;
  const worth = Number(line.unitPrice ?? 0) * (Number.parseInt(line.quantity ?? "1", 10) || 1);
  return Number.isFinite(worth) && worth > 0 ? worth : null;
}

/** The worth of every gift still on the order; null when there is none or its price is unknown. */
export function orderGiftsWorth(lines: readonly GiftWorthLine[] | null | undefined): number | null {
  const total = (lines ?? [])
    .filter((line) => !line.cancelled)
    .reduce((sum, line) => sum + (giftLineWorth(line) ?? 0), 0);
  return total > 0 ? total : null;
}
