import { CardRating } from "@/features/catalog/components/CardRating";
import type { CardRatingValue } from "@/features/catalog/utils/cardRating";
import { cardScent, cardScentMore, cardTopLine } from "@/styles/productCard";

/** How many scent families a card names, as in the design ("WOODY · AROMATIC"). */
const SHOWN = 2;

/** The backend's family codes as the words it labels them with ("white-floral": "White Floral"). */
export function scentLabels(codes: readonly string[] | null | undefined): string[] {
  return (codes ?? [])
    .slice(0, SHOWN)
    .map((code) =>
      code
        .split("-")
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" "),
    )
    .filter(Boolean);
}

/** The families as words, for a line in the `cardScent` look: phones show the first alone. */
export function ScentWords({ codes, firstOnly }: { codes?: readonly string[] | null; firstOnly?: boolean }) {
  const [main, ...rest] = scentLabels(codes);
  const more = firstOnly ? [] : rest;
  if (!main) return null;
  return (
    <bdi>
      {main}
      {more.length ? <span className={cardScentMore}>{` · ${more.join(" · ")}`}</span> : null}
    </bdi>
  );
}

/** Whether a card has anything for its line above the name: a row or rail of cards keeps the line if one has. */
export function hasTopLine(product: { fragranceFamilyCodes?: readonly string[] | null; rating?: CardRatingValue | null }): boolean {
  return scentLabels(product.fragranceFamilyCodes).length > 0 || (product.rating?.count ?? 0) > 0;
}

/**
 * The line above a product card's name (every Swiss Arabian card): the scent's main families, and the
 * stars at its end (owner, 2026-12-29). The families are the product's own data, so they read the same
 * on the card and the product page. A product without families or stars (a gift set) has no line, unless
 * a card beside it has one: then its line stays empty, so the names of a row start level (owner,
 * 2026-12-26). A grid does that by itself (`productGridGap`); a rail asks for it with `keepLine`.
 */
export function CardScent({
  codes,
  rating,
  keepLine = false,
  firstOnly = false,
  className = "",
}: {
  codes?: readonly string[] | null;
  rating?: CardRatingValue | null;
  keepLine?: boolean;
  /** A narrow card: one family on laptops too, so the stars leave room for a whole word. */
  firstOnly?: boolean;
  /** For the kept empty line only. */
  className?: string;
}) {
  if (!hasTopLine({ fragranceFamilyCodes: codes, rating })) {
    return keepLine ? <span className={`${cardTopLine} ${cardScent} ${className}`} aria-hidden="true">{"\u00a0"}</span> : null;
  }
  return (
    <span className={cardTopLine}>
      {scentLabels(codes).length ? (
        <span className={cardScent}>
          <ScentWords codes={codes} firstOnly={firstOnly} />
        </span>
      ) : null}
      <CardRating rating={rating} />
    </span>
  );
}
