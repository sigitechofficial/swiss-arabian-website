"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useEffect, useMemo, useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { MERCH_RAIL_SLUGS } from "@/features/merchandising";
import { ProductCompanions } from "@/features/promotions/components/ProductCompanions";
import { RecentlyViewed } from "@/features/promotions/components/RecentlyViewed";
import { pageContainer } from "@/styles/siteChrome";
import { crumbsList } from "@/styles/shopChrome";
import { pdpCrumbs, pdpHero, pdpSplit, relatedEm } from "@/styles/pdpChrome";
import { useProductDetailPage } from "../hooks/useProductDetailPage";
import type { ProductDetail } from "../types/product";
import { concentrationLabel } from "../constants/catalogProducts";
import type { ProductDetailContent } from "../constants/productDetailContent";
import { notesBlurb, notesSectionTitle } from "../utils/pdpMetafields";
import { PdpReviews } from "./PdpReviews";
import { PdpBuyBox } from "./pdp/PdpBuyBox";
import { PdpComposition } from "./pdp/PdpComposition";
import { PdpGallery } from "./pdp/PdpGallery";
import { PdpPrVideo } from "./pdp/PdpPrVideo";
import { PdpSectionBar } from "./pdp/PdpSectionBar";
import { PdpRelatedRail } from "./pdp/PdpRelatedRail";
import { PdpSetContents } from "./pdp/PdpSetContents";
import { collectionHeadingName } from "../utils/collectionHeadingName";
import { setForVariant } from "../utils/pdpBundles";
import { policyLinkList } from "@/features/site-pages/policyLinks";
import { useMarketShippingFacts } from "../hooks/useMarketShippingFacts";
import type { MarketShippingFacts } from "../types/pdpShipping";
import { shippingRows } from "../utils/pdpShipping";
import { productFactsLine } from "../utils/cardFacts";

const EMPTY_CONTENT: ProductDetailContent = {
  story: "",
  notes: [],
  wear: "",
  authenticity: "",
};

export function ProductDetailPageView({
  product: serverDetail,
  serverZoneCode = null,
  slug: routeSlug,
  share = null,
  shippingFacts: serverShippingFacts = null,
}: {
  product: ProductDetail | null;
  /** Market the server rendered `product` for (the storefront's default market). */
  serverZoneCode?: string | null;
  slug: string;
  /** Canonical product address (absolute) and share image, from the server. */
  share?: { url: string; image?: string | null } | null;
  /** Cash on delivery and policy pages of `serverZoneCode`, from the server. */
  shippingFacts?: MarketShippingFacts | null;
}) {
  const copy = useShopCopy();
  const locale = useShopLocale();
  const page = useProductDetailPage({ product: serverDetail, serverZoneCode, slug: routeSlug });
  const {
    detail: apiProduct,
    product,
    slug,
    zoneCode,
    metafields,
    moreDetails,
    livePyramid,
    pdpReviews,
    reviewSummary,
    showReviewRating,
    daysLine,
    leavesLine,
    thresholdLine,
    returnLine,
    shippingPromise,
    cartLine,
    galleryImages,
    prVideo,
    description,
    markImageFailed: markFailed,
    moreFromCollection,
    related,
    youMayAlsoLike,
    clientStillLoading,
    loadFailed,
  } = page;

  const content = useMemo<ProductDetailContent>(() => {
    const story = apiProduct?.description?.trim() || "";
    return { ...EMPTY_CONTENT, story };
  }, [apiProduct]);
  const shippingFacts = useMarketShippingFacts(serverShippingFacts, serverZoneCode);

  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = requestAnimationFrame(() => setReveal(true));
    return () => cancelAnimationFrame(id);
  }, [slug]);

  // Related cards preload their own hover art (card-sized, when idle, and
  // only on hover-capable screens) via `useLoadedImages`.

  if (!product) {
    if (clientStillLoading) {
      return (
        <div>
          <section className={`${pageContainer} py-[clamp(3.5rem,8vw,7rem)]`} aria-busy="true" />
        </div>
      );
    }
    // A product that does not exist answers 404 on the server. Getting here
    // after a failed request means the store could not be reached: say so.
    if (loadFailed) {
      return (
        <div>
          <section className={`${pageContainer} py-[clamp(3.5rem,8vw,7rem)]`} role="alert">
            <h1 className="font-display text-display leading-[1.05] font-medium tracking-[0.005em]">
              {copy("productLoadFailed")}
            </h1>
            <p className="mt-4">
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={page.retry}
              >
                {copy("tryAgain")}
              </button>
            </p>
          </section>
        </div>
      );
    }
    return (
      <div>
        <section className={`${pageContainer} py-[clamp(3.5rem,8vw,7rem)]`}>
          <h1 className="font-display text-display leading-[1.05] font-medium tracking-[0.005em]">
            {copy("productMissing")}
          </h1>
          <p className="mt-4 max-w-measure-62 text-base leading-[1.7] text-[var(--ink-2,#5b5148)]">
            <LocaleLink href="/products">{copy("backToProducts")}</LocaleLink>
          </p>
        </section>
      </div>
    );
  }

  // The server's format line names the kind and the size ("EDP 100ML", 743); else the size alone, else the kind.
  // Built as the cards build theirs ("EDP · Men · 100ML"); the typed text only where the fields cannot say it.
  const formatLabel =
    productFactsLine(product, copy, locale) ||
    product.formatLabel?.trim() ||
    metafields?.size?.trim() ||
    (product.concentration ? concentrationLabel(copy, product.concentration) : "");
  const notesHeading = notesSectionTitle(metafields, copy("pdp.composition.tab.notes"), locale);
  const notesRows = livePyramid;
  // A pre-packed set: what the variant on the page contains here (UAE-G81).
  const set = setForVariant(apiProduct?.sets, product.variantId);

  return (
    // Nothing heavier than medium on the product page (owner's rule, app/globals.css).
    <div data-weight-cap="">
      <section className={pdpHero} aria-labelledby="product-name" data-reveal={reveal ? "play" : undefined}>
        <div className={pageContainer}>
          <nav className={pdpCrumbs} aria-label={copy("account.breadcrumbNav")}>
            <ol className={crumbsList} role="list">
              <li>
                <LocaleLink href="/">{copy("home")}</LocaleLink>
              </li>
              {moreFromCollection ? (
                <li>
                  <LocaleLink className="capitalize" href={`/collections/${moreFromCollection.slug}`}>
                    {titleWords(moreFromCollection.name)}
                  </LocaleLink>
                </li>
              ) : null}
              <li aria-current="page">{titleWords(product.title)}</li>
            </ol>
          </nav>
          <div className={pdpSplit}>
            <PdpGallery
              images={galleryImages}
              title={product.title}
              resetKey={slug}
              outOfStock={product.price != null && (product.isSellable === false || product.inStock === false)}
              onImageError={markFailed}
            />
            <PdpBuyBox
              product={product}
              formatLabel={formatLabel}
              description={description}
              reviewSummary={reviewSummary}
              showReviewRating={showReviewRating}
              metafields={metafields}
              daysLine={daysLine}
              leavesLine={leavesLine}
              thresholdLine={thresholdLine}
              returnLine={returnLine}
              orderCutoff={shippingPromise?.orderCutoff ?? null}
              zoneCode={zoneCode}
              cartLine={cartLine}
              collection={apiProduct?.rangeCollection ?? null}
              familyCode={apiProduct?.fragranceFamilyCodes?.[0] ?? null}
              share={share}
            />
          </div>
        </div>
      </section>

      <PdpSectionBar hasReviews={Boolean(reviewSummary?.reviewCount)} />

      {set ? <PdpSetContents set={set} /> : null}

      <PdpComposition
        product={product}
        content={content}
        metafields={metafields}
        formatLabel={formatLabel}
        collectionName={moreFromCollection ? titleWords(moreFromCollection.name) : null}
        notesHeading={notesHeading}
        notesRows={notesRows}
        notesBlurb={notesBlurb(metafields)}
        showNotes={livePyramid.length > 0}
        shippingRows={shippingRows(shippingPromise, shippingFacts, copy, apiProduct?.codAllowed)}
        policyLinks={policyLinkList(shippingFacts.policies, ["SHIPPING", "REFUND", "EXCHANGE"])}
        resetKey={slug}
        moreDetails={moreDetails}
      />

      <PdpReviews
        // A new product starts the reviews list again (filters, "view more").
        key={apiProduct?.id ?? product.id}
        productId={apiProduct?.id ?? product.id}
        productTitle={product.title}
        productImage={galleryImages[0] ?? null}
        variantId={product.variantId}
        reviews={pdpReviews}
      />

      {apiProduct?.id ? (
        <ProductCompanions
          productId={apiProduct.id}
          marketCode={zoneCode}
          omitGroupIds={youMayAlsoLike.length > 0 ? ["also"] : []}
          omitCollectionSlugs={related.length && moreFromCollection ? [moreFromCollection.slug] : []}
          fallback={null}
        />
      ) : null}
      {youMayAlsoLike.length ? (
        <PdpRelatedRail
          id="also-like-heading"
          surface="pdp_also_like"
          heading={
            <TextWithLinks
              text={copy("pdp.related.alsoLike", linkSlots(["em"]))}
              links={{ em: <em className={relatedEm}>{copy("pdp.related.alsoLikeEm")}</em> }}
            />
          }
          seeAllHref={`/collections/${MERCH_RAIL_SLUGS.pdpAlsoLike}`}
          products={youMayAlsoLike}
        />
      ) : null}
      {related.length && moreFromCollection ? (
        <PdpRelatedRail
          id="related-heading"
          surface="pdp_more_from_collection"
          heading={copy("pdp.related.moreFrom", { collection: collectionHeadingName(moreFromCollection.name) })}
          seeAllHref={`/collections/${moreFromCollection.slug}`}
          products={related}
        />
      ) : null}
      <RecentlyViewed excludeProductId={apiProduct?.id ?? product.id} />

      {prVideo ? (
        <PdpPrVideo
          video={prVideo}
          poster={galleryImages[0]}
          title={product.title}
          resetKey={slug}
          onError={markFailed}
        />
      ) : null}
    </div>
  );
}
