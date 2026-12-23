import { cardScent } from "@/styles/productCard";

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

/**
 * The scent's main notes above a product card's name (every Swiss Arabian card). They are the product's own data, so they
 * read the same on the card and the product page. `reserve` keeps the line's height for a product
 * without any (a gift set), so the names of one row stay level.
 */
export function CardScent({ codes, reserve = false }: { codes?: readonly string[] | null; reserve?: boolean }) {
  const labels = scentLabels(codes);
  if (!labels.length) return reserve ? <p className={cardScent} aria-hidden="true" /> : null;
  return (
    <p className={cardScent}>
      <bdi>{labels.join(" · ")}</bdi>
    </p>
  );
}
