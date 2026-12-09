import { cardTags, cardTagsNew } from "@/styles/productCard";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { PRODUCT_BADGE_LABEL, type ProductBadge } from "../constants/productBadges";

/** The card's badge as the backend decided it for this list (UAE-G645); nothing when null. */
export function ProductCardTags({ badge }: { badge?: ProductBadge | null }) {
  const t = useShopCopy();
  if (!badge) return null;

  return (
    <p className={badge === "new" ? `${cardTags} ${cardTagsNew}` : cardTags}>
      <span>{t(PRODUCT_BADGE_LABEL[badge])}</span>
    </p>
  );
}
