"use client";

import type { ComponentType } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchProducts } from "@/features/catalog/api/catalog.service";
import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { usePromotionDiscovery } from "@/features/promotions/hooks/usePromotionDiscovery";
import { cardOfferFor } from "@/features/promotions/types/discovery";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { type CardExtras, LabelCard, PhotoCard, PlateCard, QuietCard, RisingBottleCard, RowCard, SideSizesCard, WideCard } from "./cards";

/** One scent with linked sizes, then products with several photos. */
const WANTED = ["shaghaf-oud-edp-75ml", "vanilla-01", "soul-of-bali", "shaghaf-oud-azraq"];

const FOUR = "grid-cols-4 gap-x-6 gap-y-8 max-[1023px]:grid-cols-2 max-[767px]:gap-x-3";
const TWO = "grid-cols-2 gap-6 max-[1023px]:grid-cols-1 max-[767px]:gap-4";

type Design = { id: string; name: string; about: string; grid?: string; Card: ComponentType<{ product: CatalogProduct }> };

const DESIGNS: Design[] = [
  { id: "1", name: "1. Current card", about: "What the shop has today.", Card: CatalogProductCard },
  {
    id: "2",
    name: "2. Like Ajmal, in our style",
    about: "The bottle rises out of a rounded panel. On hover the photo changes and \"Add to bag\" opens into quantity and Add.",
    Card: RisingBottleCard,
  },
  {
    id: "3",
    name: "3. One-piece card",
    about: "Name, bottle, size and price are one object, like a printed perfume label.",
    Card: LabelCard,
  },
  {
    id: "4",
    name: "4. Quiet card",
    about: "Only the bottle, its name and price. A small + adds it; it opens into - 1 +.",
    Card: QuietCard,
  },
  {
    id: "5",
    name: "5. Photo card",
    about: "Full-width photo. Move the mouse across it (or swipe on a phone) to see the other photos.",
    Card: PhotoCard,
  },
  {
    id: "6",
    name: "6. Wide card",
    about: "Photo on one side, details on the other. Two in a row, one on a phone. Good for best sellers.",
    grid: TWO,
    Card: WideCard,
  },
  {
    id: "7",
    name: "7. Scene card",
    about: "The product's scene photo leads, with a small name plate over its foot. Hover shows the plain bottle.",
    Card: PlateCard,
  },
  {
    id: "8",
    name: "8. Side sizes card",
    about: "Sizes run down the side of the photo. The clearest way to show many sizes.",
    Card: SideSizesCard,
  },
  {
    id: "9",
    name: "9. Row card",
    about: "Small rows: many products on one screen. Good for search and phones.",
    grid: "grid-cols-2 gap-x-10 max-[1023px]:grid-cols-1",
    Card: RowCard,
  },
];

/** Pretend values, so the page shows every tag: a product with all of them, and a sold-out one. */
const PRETEND: Record<string, Partial<CatalogProduct> & CardExtras> = {
  "shaghaf-oud-edp-75ml": { rating: { average: 4.7, count: 27 } },
  "vanilla-01": { rating: { average: 5, count: 3 } },
  "soul-of-bali": { merchBadge: "new", inStock: false },
  "shaghaf-oud-azraq": { fewLeft: 3, rating: { average: 4.8, count: 1204 }, offer: "Bundle: buy 3, get 15% off", offerPercent: 15 },
};

function pick(products: CatalogProduct[]): CatalogProduct[] {
  const wanted = WANTED.flatMap((slug) => products.find((p) => p.slug === slug) ?? []);
  const others = products.filter((p) => p.imageUrl && !wanted.includes(p));
  return [...wanted, ...others].slice(0, 4);
}

export function CardDesigns() {
  const market = useSelectedCatalogMarket();
  const { data, isError } = useQuery({
    queryKey: ["card-designs", market?.zoneCode, market?.languageCode],
    queryFn: () => fetchProducts(market?.zoneCode, { page: 1, limit: 100 }, market),
    enabled: Boolean(market),
  });
  const picked = pick((data?.products ?? []) as CatalogProduct[]);
  const discovery = usePromotionDiscovery(picked.map((product) => product.id));
  const products = picked.map((product) => {
    const { promotionBadge: offer, promotionPercent: offerPercent } = cardOfferFor(discovery.data, product.id);
    return { ...product, offer, offerPercent, ...PRETEND[product.slug] };
  });

  return (
    <div className="mx-auto w-full max-w-[1240px] px-[var(--chrome-edge,1rem)] py-10">
      <h1 className="m-0 text-title font-medium">Product card designs</h1>
      <p className="mt-2 mb-0 text-body text-[var(--ink-2)]">Samples to choose from, not final. Stars, bundle, low stock and sold out are examples, and some sizes and prices are made up.</p>
      {isError ? <p>The products did not load. Please refresh the page.</p> : null}
      <WishlistStatusScope>
        {DESIGNS.map(({ id, name, about, grid = FOUR, Card }) => (
          <section key={id} id={`design-${id}`} className="mt-12 scroll-mt-40 border-t border-[var(--line)] pt-8">
            <h2 className="m-0 text-title font-medium">{name}</h2>
            <p className="mt-1 mb-6 text-label text-[var(--ink-2)]">{about}</p>
            <ul className={`m-0 grid list-none p-0 ${grid} ${id === "1" ? "" : "gap-y-0!"}`} data-design={id}>
              {products.map((product) => (
                <Card key={product.id} product={product} />
              ))}
            </ul>
          </section>
        ))}
      </WishlistStatusScope>
    </div>
  );
}
