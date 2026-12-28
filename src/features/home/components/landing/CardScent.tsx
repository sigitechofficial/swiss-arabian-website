"use client";

import { familyWords, useFamilyName } from "@/lib/site/useFamilyName";
import { cardScent, cardScentMore } from "@/styles/productCard";

/** How many scent families a card names, as in the design ("WOODY · AROMATIC"). */
const SHOWN = 2;

/** The family codes a card names: the first two. */
export function shownFamilies(codes: readonly string[] | null | undefined): string[] {
  return (codes ?? []).filter((code) => familyWords(code)).slice(0, SHOWN);
}

/** The families as words, for a line in the `cardScent` look: phones show the first alone. */
export function ScentWords({ codes }: { codes?: readonly string[] | null }) {
  const familyName = useFamilyName();
  const [main, ...more] = shownFamilies(codes).map(familyName);
  if (!main) return null;
  return (
    <bdi>
      {main}
      {more.length ? <span className={cardScentMore}>{` · ${more.join(" · ")}`}</span> : null}
    </bdi>
  );
}

/**
 * The scent's main families above a product card's name (every Swiss Arabian card). They are the
 * product's own data, so they read the same on the card and the product page. A product without any
 * (a gift set) has no line, unless a card beside it has one: then its line stays empty, so the names
 * of a row start level (owner, 2026-12-26). A grid does that by itself (`productGridGap`); a rail asks
 * for it with `keepLine`.
 */
export function CardScent({ codes, keepLine = false }: { codes?: readonly string[] | null; keepLine?: boolean }) {
  if (!shownFamilies(codes).length) {
    return keepLine ? <p className={cardScent} aria-hidden="true">{"\u00a0"}</p> : null;
  }
  return (
    <p className={cardScent}>
      <ScentWords codes={codes} />
    </p>
  );
}
