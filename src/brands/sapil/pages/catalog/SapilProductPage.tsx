"use client";

import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { useMemo, useRef } from "react";
import { canBuyNow } from "@/features/catalog/utils/productPrice";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { useProductDetailPage } from "@/features/catalog/hooks/useProductDetailPage";
import type { ProductDetail } from "@/features/catalog/types/product";
import { useMarketMerchSettings } from "@/features/markets/hooks/useMarketMerchSettings";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { firstCurrencyCode } from "@/lib/format/money";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Breadcrumbs, Button, Wrap } from "../../ui";
import { CatalogRoot } from "../../components/catalog/CatalogRoot";
import { GridMessage } from "../../components/catalog/ProductGrid";
import { productTile } from "../../components/product/productCardModel";
import { formatSapilPrice } from "../../components/shared/money";
import { SapilLocaleLink } from "../../components/product/SapilLocaleLink";
import { noteRows } from "../../components/product-page/notes";
import { NotesJourney } from "../../components/product-page/NotesJourney";
import { PdpBuyBox } from "../../components/product-page/PdpBuyBox";
import { PdpGallery } from "../../components/product-page/PdpGallery";
import { PdpCompanions } from "../../components/product-page/PdpCompanions";
import { PdpRelatedRail } from "../../components/product-page/PdpRelatedRail";
import { PdpRecentlyViewed } from "../../components/product-page/PdpRecentlyViewed";
import { PdpReviews } from "../../components/product-page/PdpReviews";
import { StickyBuyBar } from "../../components/product-page/StickyBuyBar";
import { PdpPrVideo } from "../../components/product-page/PdpPrVideo";

/**
 * `/products/[handle]` (v9 product): gallery and buy box, notes journey,
 * reviews, "More to fall for" and the sticky add-to-bag bar. Everything but
 * the look comes from the shared `useProductDetailPage`; the route keeps the
 * product JSON-LD, Open Graph tags and metadata.
 */
export function SapilProductPage({
  product: serverDetail,
  serverZoneCode = null,
  slug: routeSlug,
  share = null,
}: {
  product: ProductDetail | null;
  serverZoneCode?: string | null;
  slug: string;
  /** Canonical product address and share image (the share row under the buy box). */
  share?: { url: string; image?: string | null } | null;
}) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const { delivery } = useMarketMerchSettings();
  const page = useProductDetailPage({ product: serverDetail, serverZoneCode, slug: routeSlug });
  const { product, detail } = page;
  const addRowRef = useRef<HTMLDivElement>(null);
  const marketCurrency = useMarketCurrency();
  const currency = firstCurrencyCode(product?.currency, marketCurrency);
  const money = useMemo(() => (n: number) => formatSapilPrice(n, currency, locale), [currency, locale]);
  // This shopper's price, once for the page: the buy box, its instalments and the sticky bar all
  // read it (list, markdown and automatic discount by the one rule, D56), so they never disagree.
  const priced = useMemo(() => (product ? { ...product, currency } : null), [product, currency]);
  const displayPrice = useProductDisplayPrice(priced);

  const rail = useMemo(() => {
    const seen = new Set<string>();
    return [...page.youMayAlsoLike, ...page.related].filter((p) => !seen.has(p.id) && Boolean(seen.add(p.id))).slice(0, 8);
  }, [page.related, page.youMayAlsoLike]);

  if (!product) {
    return (
      <CatalogRoot>
        <Wrap className="py-[clamp(56px,8vw,112px)]">
          {page.clientStillLoading ? (
            <div aria-busy="true" role="status" aria-label={t("common.loading")} className="min-h-[50vh]" />
          ) : page.loadFailed ? (
            <GridMessage
              role="alert"
              title={t("product.loadFailed")}
              action={
                <Button variant="line" onClick={page.retry}>
                  {t("common.tryAgain")}
                </Button>
              }
            />
          ) : (
            <GridMessage
              title={t("product.missingTitle")}
              action={
                <Button href="/products" LinkComponent={SapilLocaleLink}>
                  {t("product.backToShop")}
                </Button>
              }
            >
              {t("product.missingBody")}
            </GridMessage>
          )}
        </Wrap>
      </CatalogRoot>
    );
  }

  const tile = productTile(product);
  const rows = noteRows(page.metafields);
  const collection = page.moreFromCollection;
  const buyable = canBuyNow({ ...product, currency });

  return (
    <CatalogRoot>
      <Wrap>
        <Breadcrumbs label={t("content.breadcrumb")}
          LinkComponent={SapilLocaleLink}
          items={[
            { label: t("catalog.home"), href: "/" },
            ...(collection ? [{ label: collection.name, href: `/collections/${collection.slug}` }] : []),
            { label: product.title },
          ]}
        />
        {/* Swiss Arabian's split (pdpChrome pdpSplit, 1.15 : 1): the capped image sits centred in the first column. */}
        <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-[56px] items-start pt-[16px] pb-[44px] max-900:grid-cols-1 max-900:gap-[28px] max-900:pb-[36px] max-749:pb-[28px]">
          <PdpGallery
            images={page.galleryImages}
            name={product.title}
            tile={tile}
            resetKey={page.slug}
            onImageError={page.markImageFailed}
          />
          <PdpBuyBox
            product={product}
            description={page.description}
            metafields={page.metafields}
            collection={collection}
            reviewSummary={page.reviewSummary}
            showReviewRating={page.showReviewRating}
            shippingPromise={page.shippingPromise}
            codAllowed={page.detail?.codAllowed}
            marketDelivery={delivery}
            cartLine={page.cartLine}
            money={money}
            displayPrice={displayPrice}
            returnPromise={page.returnPromise}
            addRowRef={addRowRef}
            concentration={detail?.concentration}
            share={share}
            moreDetails={page.moreDetails}
          />
        </div>
      </Wrap>
      <NotesJourney rows={rows} photos={page.galleryImages.slice(2)} t={t} />
      <PdpReviews key={detail?.id ?? product.id} productId={detail?.id ?? product.id} productTitle={product.title} reviews={page.pdpReviews} />
      {detail?.id ? (
        // Companion offers; "also" is left out because "More to fall for" already has those bottles.
        <PdpCompanions productId={detail.id} marketCode={page.zoneCode} money={money} omitGroupIds={rail.length ? ["also"] : []} />
      ) : null}
      <PdpRelatedRail products={rail} />
      <PdpRecentlyViewed excludeProductId={detail?.id ?? product.id} />
      {buyable ? (
        <StickyBuyBar
          watchRef={addRowRef}
          name={product.title}
          price={
            displayPrice?.pending ? (
              <PendingPrice text={money(displayPrice.now)} />
            ) : displayPrice ? (
              money(displayPrice.now)
            ) : (
              t("product.unavailable")
            )
          }
          image={page.galleryImages[0]}
          tile={tile}
          product={product}
          cartLine={page.cartLine}
        />
      ) : null}
      {page.prVideo ? (
        <PdpPrVideo video={page.prVideo} poster={page.galleryImages[0]} title={product.title} resetKey={page.slug} onError={page.markImageFailed} />
      ) : null}
    </CatalogRoot>
  );
}
