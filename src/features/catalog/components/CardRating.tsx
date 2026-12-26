"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { cardRating, cardRatingStar } from "@/styles/productCard";
import { visuallyHidden } from "@/styles/siteChrome";

/**
 * "★ 4.3 (12)" under a product card's name, never on the photo (owner, 2026-12-26: it looked odd
 * there, on phones and laptops). Nothing for a product without reviews. The backend decides when a
 * market shows stars, by the product page's own rule.
 */
export function CardRating({ rating }: { rating?: { average: number; count: number } | null }) {
  const t = useShopCopy();
  if (!rating || rating.count < 1) return null;
  const average = rating.average.toFixed(1);
  return (
    <span className={cardRating} data-card-rating>
      <span className={visuallyHidden}>
        {t("reviews.cardRating", { average, count: rating.count })}
      </span>
      <span className={cardRatingStar} aria-hidden="true">
        ★
      </span>
      <bdi dir="ltr" aria-hidden="true">
        {average} ({rating.count})
      </bdi>
    </span>
  );
}
