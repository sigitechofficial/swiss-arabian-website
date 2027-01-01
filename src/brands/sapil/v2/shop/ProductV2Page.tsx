"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { MoreDetailsRows } from "@/features/catalog/components/moreDetails/ProductMoreDetails";
import { useProductDetailPage } from "@/features/catalog/hooks/useProductDetailPage";
import { useProductPurchase } from "@/features/catalog/hooks/useProductPurchase";
import { cutoffParts, useMinutesToCutoff } from "@/features/catalog/hooks/useOrderCutoff";
import type { ProductDetail } from "@/features/catalog/types/product";
import { canBuyNow } from "@/features/catalog/utils/productPrice";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { useMarketMerchSettings } from "@/features/markets/hooks/useMarketMerchSettings";
import { useRecentlyViewedProducts } from "@/features/promotions/hooks/useRecentlyViewedProducts";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { leavesOnText } from "@/lib/format/closedDays";
import { firstCurrencyCode } from "@/lib/format/money";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { formatSapilPrice } from "../../components/shared/money";
import { useCardFactWords } from "../../components/product/SapilProductCard";
import { SapilWishlistButton } from "../../components/product/SapilWishlistButton";
import { deliveryPerks } from "../../components/product-page/deliveryPerks";
import { DeliveryPerksList } from "../../components/product-page/DeliveryPerksList";
import { useSapilMoreDetailsWords } from "../../components/product-page/moreDetails";
import { noteRows } from "../../components/product-page/notes";
import { PdpCompanions } from "../../components/product-page/PdpCompanions";
import { PdpDescription, type PdpDescriptionClasses } from "../../components/product-page/PdpDescription";
import { PdpInstalments } from "../../components/product-page/PdpInstalments";
import { PdpOffers } from "../../components/product-page/PdpOffers";
import { PdpPrVideo } from "../../components/product-page/PdpPrVideo";
import { PdpReviews } from "../../components/product-page/PdpReviews";
import { PdpShare } from "../../components/product-page/PdpShare";
import { SapilStockAlert } from "../../components/product-page/SapilStockAlert";
import { V2ProductTile } from "./V2ProductTile";
import { V2ShopFrame } from "./V2ShopFrame";

/** The v2 details rows (Settings → Metafields fields the website shows), in the page's ruled-list look. */
/** The folded description in v2's own look (v2Shop.css), as the Details row. */
const V2_DESCRIPTION_CLASSES: PdpDescriptionClasses = {
  root: "v2-descbox",
  toggle: "v2-desct",
  arrow: "v2-desca",
  text: "v2-desc",
};

const V2_MORE_DETAILS_CLASSES = {
  list: "v2-dl",
  row: "v2-dl-row",
  term: "v2-dl-t",
  value: "v2-dl-v",
  link: "v2-dl-a",
  images: "v2-dl-imgs",
  image: "v2-dl-img",
  items: "v2-dl-items",
};

const Arrow = ({ back = false }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className={back ? "bk" : undefined}>
    <path d={back ? "M13 8H3M7 4 3 8l4 4" : "M3 8h10M9 4l4 4-4 4"} />
  </svg>
);

/** A v2 rail of product tiles (the landing's shelf with its two round arrows). */
function V2Rail({ id, title, sub, products }: { id: string; title: string; sub?: string; products: Parameters<typeof V2ProductTile>[0]["product"][] }) {
  const t = useSapilCopy();
  const rail = useRef<HTMLDivElement>(null);
  if (!products.length) return null;
  const go = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollBy({ left: dir * rtl * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <section className="v2-band v2-rail" aria-labelledby={id}>
      <div className="v2-wrap">
        <div className="v2-rail-head">
          <div>
            {/* Product pages: headings only for the product's own content (SEO audit p12). */}
            <p id={id} className="v2-ttl">{title}</p>
            {sub ? <p className="v2-sub">{sub}</p> : null}
          </div>
          <div className="v2-arws">
            <button type="button" className="arw" aria-label={t("product.previous")} onClick={() => go(-1)}>
              <Arrow back />
            </button>
            <button type="button" className="arw" aria-label={t("product.next")} onClick={() => go(1)}>
              <Arrow />
            </button>
          </div>
        </div>
        <WishlistStatusScope>
          <div ref={rail} className="v2-rail-sc">
            {products.map((p) => (
              <V2ProductTile key={p.id} product={p} sizes="(max-width: 760px) 46vw, (max-width: 1100px) 31vw, 300px" />
            ))}
          </div>
        </WishlistStatusScope>
      </div>
    </section>
  );
}

/**
 * Sapil v2 product page (Website → Page designs → Product → Design 2): the landing's pattern over the shop's one
 * product logic (`useProductDetailPage`, `useProductPurchase`, this shopper's price D56, stock limits, offers,
 * instalments, stock alerts, wishlist, reviews, companions). Everything Design 1 shows is here; the route keeps the
 * product JSON-LD, Open Graph tags and metadata.
 */
export function ProductV2Page({
  product: serverDetail,
  serverZoneCode = null,
  slug: routeSlug,
  share = null,
}: {
  product: ProductDetail | null;
  serverZoneCode?: string | null;
  slug: string;
  share?: { url: string; image?: string | null } | null;
}) {
  const t = useSapilCopy();
  const shared = useShopCopy();
  const locale = useShopLocale();
  const { delivery } = useMarketMerchSettings();
  const page = useProductDetailPage({ product: serverDetail, serverZoneCode, slug: routeSlug });
  const { product, detail } = page;
  const marketCurrency = useMarketCurrency();
  const currency = firstCurrencyCode(product?.currency, marketCurrency);
  const money = useMemo(() => (n: number) => formatSapilPrice(n, currency, locale), [currency, locale]);
  const priced = useMemo(() => (product ? { ...product, currency } : null), [product, currency]);
  const displayPrice = useProductDisplayPrice(priced);
  const recently = useRecentlyViewedProducts(detail?.id ?? product?.id ?? "", 8).products;
  const rail = useMemo(() => {
    const seen = new Set<string>();
    return [...page.youMayAlsoLike, ...page.related].filter((p) => !seen.has(p.id) && Boolean(seen.add(p.id))).slice(0, 8);
  }, [page.related, page.youMayAlsoLike]);

  if (!product) {
    return (
      <V2ShopFrame>
        <div className="v2-wrap v2-band">
          {page.clientStillLoading ? (
            <div aria-busy="true" role="status" aria-label={t("common.loading")} className="v2-pdp-wait" />
          ) : (
            <div className="v2-state" role={page.loadFailed ? "alert" : undefined}>
              <h1 className="v2-ttl">{page.loadFailed ? t("product.loadFailed") : t("product.missingTitle")}</h1>
              {page.loadFailed ? null : <p>{t("product.missingBody")}</p>}
              {page.loadFailed ? (
                <button type="button" className="v2-btn" onClick={page.retry}>
                  {t("common.tryAgain")}
                </button>
              ) : (
                <SapilLink className="v2-btn" href="/products">
                  {t("product.backToShop")}
                </SapilLink>
              )}
            </div>
          )}
        </div>
      </V2ShopFrame>
    );
  }

  const collection = page.moreFromCollection;
  return (
    <V2ShopFrame>
      <div className="v2-wrap">
        <ol className="v2-crumbs" aria-label={t("content.breadcrumb")}>
          <li>
            <SapilLink href="/">{t("shopV2.home")}</SapilLink>
          </li>
          {collection ? (
            <li>
              <SapilLink href={`/collections/${collection.slug}`}>{collection.name}</SapilLink>
            </li>
          ) : (
            <li>
              <SapilLink href="/products">{t("shopV2.shopAllTitle")}</SapilLink>
            </li>
          )}
          <li aria-current="page">{product.title}</li>
        </ol>
        <div className="v2-pdp">
          <V2Gallery images={page.galleryImages} name={product.title} resetKey={page.slug} onImageError={page.markImageFailed} />
          <V2BuyBox
            product={product}
            concentration={detail?.concentration}
            description={page.description}
            metafields={page.metafields}
            reviewSummary={page.reviewSummary}
            showReviewRating={page.showReviewRating}
            shippingPromise={page.shippingPromise}
            marketDelivery={delivery}
            cartLine={page.cartLine}
            money={money}
            displayPrice={displayPrice}
            returnPromise={page.returnPromise}
            share={share}
            moreDetails={page.moreDetails}
            shared={shared}
          />
        </div>
      </div>
      <div className="v2-d1 sv2k">
        <PdpReviews key={detail?.id ?? product.id} productId={detail?.id ?? product.id} productTitle={product.title} reviews={page.pdpReviews} />
        {detail?.id ? <PdpCompanions productId={detail.id} marketCode={page.zoneCode} money={money} omitGroupIds={rail.length ? ["also"] : []} /> : null}
      </div>
      <V2Rail id="v2-more" title={t("shopV2.moreTitle")} sub={collection ? collection.name : undefined} products={rail} />
      <V2Rail id="v2-recent" title={t("shopV2.recentTitle")} products={recently} />
      {page.prVideo ? (
        <div className="v2-d1 sv2k">
          <PdpPrVideo video={page.prVideo} poster={page.galleryImages[0]} title={product.title} resetKey={page.slug} onError={page.markImageFailed} />
        </div>
      ) : null}
    </V2ShopFrame>
  );
}

/** The v2 gallery: one large square mist frame, the other photos as small frames under it, arrows on hover. */
function V2Gallery({ images, name, resetKey, onImageError }: { images: string[]; name: string; resetKey: string; onImageError: (src: string) => void }) {
  const t = useSapilCopy();
  const [at, setAt] = useState(0);
  useResetOnChange(resetKey, () => setAt(0));
  const n = images.length;
  const i = n ? Math.min(at, n - 1) : 0;
  return (
    <div className="v2-gal">
      <div className="v2-gal-main">
        {n ? (
          // The first photo is the page's largest picture (LCP): loaded first.
          <MediaImage key={images[i]} src={images[i]} alt={t("product.imageAlt", { name })} fill priority={i === 0} sizes="(max-width: 900px) 100vw, 54vw" onError={() => onImageError(images[i])} />
        ) : null}
        {n > 1 ? (
          <>
            <button type="button" className="arw p" aria-label={t("product.previous")} onClick={() => setAt((i - 1 + n) % n)}>
              <Arrow back />
            </button>
            <button type="button" className="arw n" aria-label={t("product.next")} onClick={() => setAt((i + 1) % n)}>
              <Arrow />
            </button>
            <span className="v2-gal-n">{t("shopV2.photoOf", { index: i + 1, total: n })}</span>
          </>
        ) : null}
      </div>
      {n > 1 ? (
        <div className="v2-gal-th">
          {images.map((src, k) => (
            <button key={src} type="button" className={k === i ? "on" : undefined} aria-label={t("shopV2.showPhoto", { index: k + 1 })} aria-pressed={k === i} onClick={() => setAt(k)}>
              <MediaImage src={src} alt="" fill sizes="80px" onError={() => onImageError(src)} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

type BuyBoxProps = {
  product: NonNullable<ReturnType<typeof useProductDetailPage>["product"]>;
  concentration?: string | null;
  description: string | null;
  metafields: ReturnType<typeof useProductDetailPage>["metafields"];
  reviewSummary: ReturnType<typeof useProductDetailPage>["reviewSummary"];
  showReviewRating: boolean;
  shippingPromise: ReturnType<typeof useProductDetailPage>["shippingPromise"];
  marketDelivery: ReturnType<typeof useMarketMerchSettings>["delivery"];
  cartLine: ReturnType<typeof useProductDetailPage>["cartLine"];
  money: (n: number) => string;
  displayPrice: ReturnType<typeof useProductDisplayPrice>;
  returnPromise: ReturnType<typeof useProductDetailPage>["returnPromise"];
  share: { url: string; image?: string | null } | null;
  moreDetails: ReturnType<typeof useProductDetailPage>["moreDetails"];
  shared: ReturnType<typeof useShopCopy>;
};

/** The v2 buy box: what Design 1's buy box shows (PdpBuyBox), in the landing's launch-band pattern. */
function V2BuyBox({
  product,
  concentration,
  description,
  metafields,
  reviewSummary,
  showReviewRating,
  shippingPromise,
  marketDelivery,
  cartLine,
  money,
  displayPrice,
  returnPromise,
  share,
  moreDetails,
  shared,
}: BuyBoxProps) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const words = useSapilMoreDetailsWords();
  const purchase = useProductPurchase(product, cartLine);
  const [status, setStatus] = useState("");
  useResetOnChange(product.slug, () => setStatus(""));
  const rows = noteRows(metafields);
  const family = metafields?.fragrance_family_text?.trim();
  const size = metafields?.size?.trim();
  const cardWords = useCardFactWords(product);
  const facts = [...(cardWords.length ? cardWords : [concentration === "edp" ? t("product.kindEdp") : concentration === "extrait" ? t("product.kindExtrait") : null, size ?? null]), family ?? null].filter(
    (w): w is string => Boolean(w),
  );
  const buyable = canBuyNow(product);
  const perks = deliveryPerks(shippingPromise, marketDelivery, returnPromise).filter((perk) => buyable || perk.kind !== "days");
  const cutoffMinutes = useMinutesToCutoff(buyable ? shippingPromise?.orderCutoff : null);
  const leavesLine = buyable ? leavesOnText(shippingPromise?.leavesOn, shared, locale) : null;
  const cutoff = cutoffMinutes == null ? null : cutoffParts(cutoffMinutes);
  const layerLabel = { top: t("product.top"), heart: t("product.heart"), base: t("product.base") };
  const [qtyFlash, setQtyFlash] = useState(false);
  useEffect(() => {
    if (!qtyFlash) return;
    const id = window.setTimeout(() => setQtyFlash(false), 1400);
    return () => window.clearTimeout(id);
  }, [qtyFlash]);

  const add = () => {
    const result = purchase.add();
    // In the bag already: the button opened the bag.
    if (result.status === "opened") return;
    setQtyFlash(result.status !== "full");
    setStatus(
      result.status === "full"
        ? t(result.limitedBy === "LINE_LIMIT" ? "product.lineLimit" : "product.fullLine", { count: result.maxQuantity })
        : result.quantity > 1
          ? t("product.addedManyToBag", { count: result.quantity, name: product.title })
          : t("product.addedToBag", { name: product.title }),
    );
  };
  const max = purchase.canIncrease ? (purchase.maxQuantity ?? Infinity) : purchase.displayQty;
  // The sticky add-to-bag bar shows once the add row has scrolled above the screen (as Design 1's StickyBuyBar).
  const addRow = useRef<HTMLDivElement>(null);
  const [rowGone, setRowGone] = useState(false);
  useEffect(() => {
    const el = addRow.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setRowGone(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const canAdd = !purchase.needsAlert && (purchase.editsLine || !purchase.room.full);

  return (
    <div className="v2-buy">
      {facts.length ? <p className="fam">{facts.join(" · ")}</p> : null}
      <h1 id="product-name" className="v2-pn">{product.title}</h1>
      {showReviewRating && reviewSummary ? (
        <a href="#reviews" className="v2-rate">
          {t("shopV2.rating", { rating: reviewSummary.averageRating.toFixed(1) })}
          <span>{t("product.reviewsCount", { count: reviewSummary.reviewCount })}</span>
        </a>
      ) : null}
      <div className="v2-pr" data-display-price={displayPrice?.pending ? undefined : displayPrice?.source}>
        {displayPrice?.pending ? <PendingPrice text={money(displayPrice.now)} /> : displayPrice ? money(displayPrice.now) : t("product.unavailable")}
        {displayPrice?.was != null && !displayPrice.pending ? (
          <s>
            <span className="sr-only">{t("product.was")} </span>
            {money(displayPrice.was)}
          </s>
        ) : null}
        {displayPrice?.percentOff && !displayPrice.pending ? <em>{t("shopV2.percentOff", { percent: displayPrice.percentOff })}</em> : null}
      </div>
      {product.fewLeft && product.price != null && product.isSellable !== false ? (
        <p data-few-left className="v2-few">{t("product.fewLeft", { count: product.fewLeft })}</p>
      ) : null}

      {rows.length ? (
        <dl className="v2-notes" aria-label={t("product.fragranceNotes")}>
          {rows.map((row) => (
            <div key={row.layer}>
              <dt>{layerLabel[row.layer]}</dt>
              <dd>{row.notes.join(", ")}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {displayPrice && !displayPrice.pending && displayPrice.now > 0 && !purchase.needsAlert ? (
        <div className="v2-inst">
          <PdpInstalments price={displayPrice.now} currency={displayPrice.currency} money={money} />
        </div>
      ) : null}

      <div ref={addRow} className="v2-addrow" data-sapil="buy-row">
        {purchase.needsAlert && purchase.unavailable ? (
          <button type="button" disabled className="v2-btn wide">
            {t("product.unavailable")}
          </button>
        ) : purchase.needsAlert ? (
          <>
            <p className="v2-oos">{t("product.outOfStock")}</p>
            <SapilStockAlert product={product} className="v2-btn wide" />
          </>
        ) : (
          <>
            <div className="v2-qty" role="group" aria-label={t("bag.quantity", { name: product.title })}>
              <button type="button" aria-label={t("bag.decrease", { name: product.title })} disabled={purchase.displayQty <= 1} onClick={() => purchase.setDisplayQuantity(purchase.displayQty - 1)}>
                −
              </button>
              <output aria-live="polite">{purchase.displayQty}</output>
              <button type="button" aria-label={t("bag.increase", { name: product.title })} disabled={purchase.displayQty >= max} onClick={() => purchase.setDisplayQuantity(purchase.displayQty + 1)}>
                +
              </button>
            </div>
            <button type="button" className="v2-btn v2-add" onClick={add} disabled={!purchase.editsLine && purchase.room.full}>
              {purchase.editsLine
                ? t("product.viewBag")
                : purchase.room.full && purchase.room.limit != null
                ? purchase.room.limitedBy === "LINE_LIMIT"
                  ? t("product.lineLimitInBag", { count: purchase.room.limit })
                  : t("bag.stockLimit", { count: purchase.room.limit })
                : qtyFlash
                  ? t("shopV2.added")
                  : t("product.addToBag")}
            </button>
          </>
        )}
        <span className="v2-wish">
          <SapilWishlistButton productId={product.id} name={product.title} variant="page" />
        </span>
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
      <div className="v2-offers">
        <PdpOffers product={product} quantity={purchase.displayQty} />
      </div>
      {/* After Add to bag, folded to its heading (owner 2027-01-01), as on Design 1. */}
      {description ? <PdpDescription text={description} classes={V2_DESCRIPTION_CLASSES} /> : null}

      {leavesLine ? <p data-leaves-on className="v2-line b">{leavesLine}</p> : null}
      {cutoff ? (
        <p data-order-cutoff className="v2-line">
          {t("product.cutoff", {
            time: !cutoff.hours
              ? t("product.cutoffMinutes", { minutes: String(cutoff.minutes) })
              : !cutoff.minutes
                ? t("product.cutoffHours", { hours: String(cutoff.hours) })
                : t("product.cutoffHoursMinutes", { hours: String(cutoff.hours), minutes: String(cutoff.minutes) }),
          })}
        </p>
      ) : null}
      <DeliveryPerksList perks={perks} money={money} v2 />
      {moreDetails.length ? (
        <details className="v2-acc">
          <summary>{t("shopV2.details")}</summary>
          <dl className="v2-dl">
            <MoreDetailsRows fields={moreDetails} words={words} classes={V2_MORE_DETAILS_CLASSES} />
          </dl>
        </details>
      ) : null}
      {share ? (
        <div className="v2-share">
          <PdpShare url={share.url} title={product.title} image={share.image} />
        </div>
      ) : null}
      {canAdd ? (
        <div className={`v2-sticky${rowGone ? " on" : ""}`} aria-hidden={!rowGone} inert={!rowGone}>
          <span className="sn">{product.title}</span>
          <span className="price">{displayPrice?.pending ? <PendingPrice text={money(displayPrice.now)} /> : displayPrice ? money(displayPrice.now) : null}</span>
          <button type="button" className="v2-btn" onClick={add}>
            {purchase.editsLine ? t("product.viewBag") : qtyFlash ? t("shopV2.added") : t("product.addToBag")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
