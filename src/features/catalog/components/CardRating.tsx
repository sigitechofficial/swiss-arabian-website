"use client";

import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { shortCount } from "../utils/shortCount";
import { cardRating, cardRatingStar } from "@/styles/productCard";
import { visuallyHidden } from "@/styles/siteChrome";

/**
 * "★ 4.3 (12)" on the line above a product card's name (`CardScent`), never on the photo (owner,
 * 2026-12-26 and 2026-12-29). From a thousand reviews the count is short ("1.2K"); the words for
 * screen readers keep it exact. Nothing for a product without reviews. The backend decides when a
 * market shows stars, by the product page's own rule.
 */
export function CardRating({ rating }: { rating?: { average: number; count: number } | null }) {
  const t = useShopCopy();
  const locale = useShopLocale();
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
        {average} ({shortCount(rating.count, locale)})
      </bdi>
    </span>
  );
}
