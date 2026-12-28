"use client";

import type { ComponentType } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchProductBySlug, fetchProducts } from "@/features/catalog/api/catalog.service";
import { productGridGap } from "@/styles/productCard";
import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { usePromotionDiscovery } from "@/features/promotions/hooks/usePromotionDiscovery";
import { cardOfferFor } from "@/features/promotions/types/discovery";
import { buyBoxNoteChips, noteNames } from "@/features/catalog/utils/pdpMetafields";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { roundMoney } from "@/lib/format/money";
import { CalmCard, type CardExtras, LabelCard, NotesCard, OpeningCard, PhotoCard, PlateCard, PyramidCard, QuietCard, RisingBottleCard, RowCard, SideSizesCard, WideCard } from "./cards";

/** A perfume for everyone, one for men, one for women, and a fourth; the rest only stand in for a missing one. */
const WANTED = ["shaghaf-oud-azraq", "edge-for-men", "areej-al-sheila", "bergamot-and-cedarwood", "shaghaf-oud-edp-75ml", "vanilla-01"];

const FOUR = "grid-cols-4 gap-x-6 gap-y-8 max-[1023px]:grid-cols-2 max-[767px]:gap-x-3";
const TWO = "grid-cols-2 gap-6 max-[1023px]:grid-cols-1 max-[767px]:gap-4";

function CurrentCard({ product }: { product: CatalogProduct & CardExtras }) {
  return <CatalogProductCard product={product} promotionBadge={product.offer} promotionPercent={product.offerPercent} />;
}

/** The shop's own rows: its card shares three lines with its neighbours (photo, scent, the rest). */
const SHOP = `grid-cols-4 max-[1023px]:grid-cols-2 ${productGridGap}`;

type Design = {
  id: string;
  name: string;
  about: string;
  grid?: string;
  Card: ComponentType<{ product: CatalogProduct }>;
  /** A second row of the same card, for products with no label and no promotion. */
  plainRow?: boolean;
};

const DESIGNS: Design[] = [
  { id: "1", name: "1. Current card", about: "What the shop has today.", grid: SHOP, Card: CurrentCard },
  {
    id: "2",
    name: "2. Like Ajmal, in our style",
    about: "The bottle rises out of a rounded panel, with its stars, type, who it is for and three notes. On hover the notes open into sizes and quantity. On a phone the three notes are small photos over their names, and the photo swipes.",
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
    about: "The bottle and a few quiet lines under it. A small + adds it; it opens into - 1 +.",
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
    about: "The product's scene photo leads, with the details under it. Hover shows the plain bottle.",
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
  {
    id: "10",
    name: "10. Notes card (new)",
    about: "The three main notes have their own place, each with a small picture, always in view.",
    Card: NotesCard,
  },
  {
    id: "11",
    name: "11. Scent pyramid card (new)",
    about: "Top, heart and base notes on the card, so a shopper knows the scent without opening the product.",
    Card: PyramidCard,
  },
  {
    id: "12",
    name: "12. Opening card (new)",
    about: "Calm at first. On hover the bottle moves up and the notes, sizes and quantity open under it, covering nothing.",
    Card: OpeningCard,
  },
  {
    id: "13",
    name: "13. Calm card (new)",
    about: "Bottle, type, who it is for, size, name, three ingredients, stars, price, one small label and the offer. A press on the size opens the others.",
    Card: CalmCard,
    plainRow: true,
  },
];

/** A product with nothing to announce: no label, no offer, no price before. */
const PLAIN: Partial<CatalogProduct> & CardExtras = { merchBadge: null, offer: null, offerPercent: null, markdown: null, compareAtPrice: null, noPriceBefore: true };

/** Made-up badges, offers and sizes by place in the row, so every market shows every kind, and several on one card. */
const SAMPLES: ReadonlyArray<(product: CatalogProduct) => Partial<CatalogProduct> & CardExtras> = [
  (product) => ({ merchBadge: "bestSeller", ...sale(product, 30), sampleSizes: true, offer: "Buy 2, get 1 free" }),
  () => ({ merchBadge: "new", offer: "Buy 3, get 15% off", offerPercent: 15 }),
  (product) => ({ merchBadge: "bestSeller", ...sale(product, 25), offer: "Free gift" }),
  () => ({ merchBadge: "new", inStock: false }),
];

function sale(product: CatalogProduct, percentOff: number): Partial<CatalogProduct> {
  if (product.price == null) return {};
  const compareAtPrice = roundMoney(product.price / (1 - percentOff / 100), product.currency);
  return { markdown: { percentOff, compareAtPrice }, compareAtPrice };
}

function pick(products: CatalogProduct[]): CatalogProduct[] {
  const wanted = WANTED.flatMap((slug) => products.find((p) => p.slug === slug && p.imageUrl) ?? []);
  const others = products.filter((p) => p.imageUrl && !wanted.includes(p));
  return [...wanted, ...others].slice(0, 4);
}

/** The four products with what lists do not send yet: their real stars and notes, from each product's own page. */
async function loadCards(market: ReturnType<typeof useSelectedCatalogMarket>): Promise<(CatalogProduct & CardExtras)[]> {
  const pages = await Promise.all([1, 2].map((page) => fetchProducts(market?.zoneCode, { page, limit: 100 }, market)));
  const picked = pick(pages.flatMap((page) => page.products) as CatalogProduct[]);
  return Promise.all(
    picked.map(async (product) => {
      const detail = await fetchProductBySlug(product.slug, market?.zoneCode, market).catch(() => null);
      const fields = detail?.pdpMetafields;
      // A note's picture is found by its English name, whatever language the page is in.
      const english = market && !market.languageCode?.startsWith("en") ? await fetchProductBySlug(product.slug, market.zoneCode, { ...market, languageCode: "en" }).catch(() => null) : detail;
      const reviews = detail?.reviews;
      return {
        ...product,
        rating: reviews?.starsVisible ? { average: reviews.summary.averageRating, count: reviews.summary.reviewCount } : null,
        notes: buyBoxNoteChips(fields),
        noteKeys: buyBoxNoteChips(english?.pdpMetafields),
        pyramid: { Top: noteNames(fields?.top_note), Heart: noteNames(fields?.middle_note), Base: noteNames(fields?.base_note) },
      };
    }),
  );
}

export function CardDesigns() {
  const market = useSelectedCatalogMarket();
  const { data, isError } = useQuery({
    queryKey: ["card-designs", market?.zoneCode, market?.languageCode],
    queryFn: () => loadCards(market),
    enabled: Boolean(market),
  });
  const picked = data ?? [];
  const discovery = usePromotionDiscovery(picked.map((product) => product.id));
  const products = picked.map((product, index) => {
    const { promotionBadge: offer, promotionPercent: offerPercent } = cardOfferFor(discovery.data, product.id);
    return { ...product, offer, offerPercent, ...SAMPLES[index]?.(product) };
  });

  return (
    <div className="mx-auto w-full max-w-[1240px] px-[var(--chrome-edge,1rem)] py-10">
      <h1 className="m-0 text-title font-medium">Product card designs</h1>
      <p className="mt-2 mb-0 text-body text-[var(--ink-2)]">Samples to choose from, not final. The stars and notes are real. The badges, offers and sold out are examples, and the five sizes and the sale prices are made up.</p>
      {isError ? <p>The products did not load. Please refresh the page.</p> : null}
      <WishlistStatusScope>
        {DESIGNS.map(({ id, name, about, grid = FOUR, Card, plainRow }) => (
          <section key={id} id={`design-${id}`} className="mt-12 scroll-mt-40 min-[768px]:-scroll-mt-20 border-t border-[var(--line)] pt-8">
            <h2 className="m-0 text-title font-medium">{name}</h2>
            <p className="mt-1 mb-6 text-label min-[768px]:mb-3 text-[var(--ink-2)]">{about}</p>
            <ul className={`m-0 grid list-none p-0 ${grid} ${grid === SHOP ? "" : "gap-y-0!"}`} data-design={id}>
              {products.map((product) => (
                <Card key={product.id} product={product} />
              ))}
            </ul>
            {plainRow ? (
              <>
                <h3 id={`design-${id}-plain`} className="mt-8 mb-3 scroll-mt-40 text-body font-medium">{name.replace(" (new)", "")}: without a label or promotion</h3>
                <ul className={`m-0 grid list-none p-0 ${grid} gap-y-0!`} data-design={`${id}-plain`}>
                  {products.map((product) => (
                    <Card key={product.id} product={{ ...product, ...PLAIN }} />
                  ))}
                </ul>
              </>
            ) : null}
          </section>
        ))}
      </WishlistStatusScope>
    </div>
  );
}
