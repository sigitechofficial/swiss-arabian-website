"use client";

import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
import { RecommendationSection } from "@/components/shared/RecommendationSection";
import { useRef } from "react";
import type { ProductSummary } from "@/features/catalog/types/product";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SECTION_PAD, SectionHead, Wrap } from "../../ui";
import { RailButtons } from "../catalog/RailButtons";
import { SapilProductCard } from "../product";

/** Rail cards: 4 → 3 (≤1100px) → 2 (≤900px) visible. */
const RAIL_SIZES = "(max-width: 900px) 50vw, (max-width: 1100px) 33vw, 340px";

/** v9 `.pdp-more`: "You may also like / More to fall for." with a card rail and arrows. */
export function PdpRelatedRail({ products }: { products: ProductSummary[] }) {
  // D56: the automatic-discount price per card, one discovery request for the rail (as SA).
  const cardOffer = useCardOffers(products.map((product) => product.id));
  const t = useSapilCopy();
  const railRef = useRef<HTMLDivElement>(null);
  if (!products.length) return null;
  return (
    <RecommendationSection
      surface="pdp_also_like"
      products={products}
      aria-labelledby="related-heading"
      className={`bg-sapil-white ${SECTION_PAD}`}
    >
      <Wrap>
        <SectionHead
          // Product pages: headings only for the product's own content (SEO audit p12).
          as="p"
          id="related-heading"
          eyebrow={t("product.youMayAlsoLike")}
          title={t("product.moreToFallFor")}
          accent={t("product.moreToFallForAccent")}
          actions={<RailButtons railRef={railRef} gap={24} previousLabel={t("product.previous")} nextLabel={t("product.next")} />}
        />
        <WishlistStatusScope>
          <div
            ref={railRef}
            className="grid grid-flow-col auto-cols-[calc((100%-72px)/4)] gap-[24px] overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-[4px] [&>*]:snap-start max-1100:auto-cols-[calc((100%-48px)/3)] max-900:auto-cols-[calc(50%-8px)] max-900:gap-[16px]"
          >
            {products.map((product) => (
              <SapilProductCard key={product.id} product={product} imageSizes={RAIL_SIZES} promoPrice={cardOffer(product.id).promoPrice} />
            ))}
          </div>
        </WishlistStatusScope>
      </Wrap>
    </RecommendationSection>
  );
}
