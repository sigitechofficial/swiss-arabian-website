import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { PromotionCampaignTile } from "@/features/promotions/components/PromotionOffers";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { catalogOfferTile, productGrid } from "@/styles/shopChrome";
import { badgeForProduct, type DiscoveryOffer, type PromotionDiscovery } from "@/features/promotions/types/discovery";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { gridEmpty } from "../../catalogChrome";
import { CatalogProductCard, type CardImagePriority } from "./CatalogProductCard";

/** The grid's first row (3 columns, 2 on smaller screens) is above the fold; the first card is usually the LCP. */
function cardImagePriority(index: number): CardImagePriority {
  if (index === 0) return "high";
  return index < 3 ? "eager" : "lazy";
}

/** First tile after four products, the next after eight. A short list keeps them at the end. */
function offerTileAt(slot: number, productCount: number): number {
  return Math.min((slot + 1) * 4, productCount);
}

type CatalogGridProps = {
  products: CatalogProduct[];
  collectionSlug?: string;
  campaignTiles: DiscoveryOffer[];
  discovery: PromotionDiscovery | null | undefined;
};

export function CatalogGrid({ products, collectionSlug, campaignTiles, discovery }: CatalogGridProps) {
  const copy = useShopCopy();
  if (products.length === 0) {
    return <p className={gridEmpty}>{copy("catalog.filters.noMatches")}</p>;
  }

  return (
    <WishlistStatusScope>
      <ul className={productGrid} role="list">
        {products.flatMap((product, index) => {
          const badge = badgeForProduct(discovery, product.id);
          const card = (
            <CatalogProductCard
              key={product.id}
              product={product}
              collectionSlug={collectionSlug}
              promotionBadge={badge?.badge}
              promotionLabel={badge?.title}
              imagePriority={cardImagePriority(index)}
            />
          );
          const tiles = campaignTiles.flatMap((offer, slot) => {
            const at = offerTileAt(slot, products.length);
            if (index !== at || at === products.length) return [];
            return [
              <li key={offer.campaignCode} className={catalogOfferTile}>
                <PromotionCampaignTile offer={offer} />
              </li>,
            ];
          });
          return [...tiles, card];
        })}
        {campaignTiles.flatMap((offer, slot) => {
          const at = offerTileAt(slot, products.length);
          if (at !== products.length) return [];
          return [
            <li key={offer.campaignCode} className={catalogOfferTile}>
              <PromotionCampaignTile offer={offer} />
            </li>,
          ];
        })}
      </ul>
    </WishlistStatusScope>
  );
}
