"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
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
import { PRODUCT_BADGE_LABEL } from "@/features/catalog/constants/productBadges";
import { PdpOtherBottles, type PdpOtherBottlesClasses } from "@/features/catalog/components/pdp/PdpOtherBottles";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { MERCH_RAIL_SLUGS } from "@/features/merchandising/constants";
import { collectionHeadingName } from "@/features/catalog/utils/collectionHeadingName";
import { formatSapilPrice } from "../../components/shared/money";
import { useCardFactWords } from "../../components/product/SapilProductCard";
import { SapilWishlistButton } from "../../components/product/SapilWishlistButton";
import { deliveryPerks } from "../../components/product-page/deliveryPerks";
import { DeliveryPerksList } from "../../components/product-page/DeliveryPerksList";
import { useSapilMoreDetailsWords } from "../../components/product-page/moreDetails";
import { noteRows } from "../../components/product-page/notes";
import { PdpCompanions } from "../../components/product-page/PdpCompanions";
import { PdpInstalments } from "../../components/product-page/PdpInstalments";
import { PdpOffers } from "../../components/product-page/PdpOffers";
import { PdpPrVideo } from "../../components/product-page/PdpPrVideo";
import { PdpReviews } from "../../components/product-page/PdpReviews";
import { PdpShare } from "../../components/product-page/PdpShare";
import { SapilStockAlert } from "../../components/product-page/SapilStockAlert";
import { V2ProductTile } from "./V2ProductTile";
import { V2ShopFrame } from "./V2ShopFrame";

/** The v2 details rows (Settings → Metafields fields the website shows), in the page's ruled-list look. */
/** The other bottles and sizes in the v2 look (v2Shop.css `.v2-sizes`). */
const V2_BOTTLE_CLASSES: PdpOtherBottlesClasses = {
  root: "v2-sizes",
  title: "v2-sizes-t",
  list: "v2-sizes-l",
  link: "v2-size",
  current: "v2-size on",
  note: "v2-size-p",
};

type V2InfoTab = { key: string; label: string; body: ReactNode };

/**
 * The product's information as one box of tabs (owner 2027-01-02, after Ounass UAE): a row of tabs (the open one
 * white, the others on mist) over the open tab's text. Every panel stays in the page's HTML (hidden, not removed),
 * so search engines still read the description. Arrow keys, Home and End move between tabs (WAI-ARIA tabs).
 */
function V2InfoTabs({ tabs }: { tabs: Array<V2InfoTab | null> }) {
  const list = tabs.filter((tab): tab is V2InfoTab => tab != null);
  const id = useId();
  const [open, setOpen] = useState(0);
  const at = Math.min(open, Math.max(0, list.length - 1));
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  if (!list.length) return null;
  const go = (i: number) => {
    const next = (i + list.length) % list.length;
    setOpen(next);
    buttons.current[next]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const step = e.key === "ArrowRight" ? (rtl ? -1 : 1) : e.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
    if (step) go(at + step);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(list.length - 1);
    else return;
    e.preventDefault();
  };
  return (
    <div className="v2-tabs" data-sapil="product-info">
      <div className="v2-tablist" role="tablist" onKeyDown={onKey}>
        {list.map((tab, i) => (
          <button
            key={tab.key}
            ref={(node) => {
              buttons.current[i] = node;
            }}
            type="button"
            role="tab"
            id={`${id}-t-${tab.key}`}
            aria-selected={i === at}
            aria-controls={`${id}-p-${tab.key}`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => setOpen(i)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {list.map((tab, i) => (
        <div key={tab.key} role="tabpanel" id={`${id}-p-${tab.key}`} aria-labelledby={`${id}-t-${tab.key}`} hidden={i !== at} className="v2-tabpanel">
          {tab.body}
        </div>
      ))}
    </div>
  );
}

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

/** One chevron on every arrow of the site: Swiss Arabian's landing chevron, 16px (owner 2027-01-02). */
const Arrow = ({ back = false }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className={back ? "bk" : undefined}>
    <path d={back ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);

/** A v2 rail of product tiles (the landing's shelf with its two round arrows). */
function V2Rail({ id, title, sub, href, products }: { id: string; title: string; sub?: string; href?: string; products: Parameters<typeof V2ProductTile>[0]["product"][] }) {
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
            {href ? (
              <SapilLink className="v2-all" href={href}>
                {t("home.viewAll")}
              </SapilLink>
            ) : null}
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
  // Two rails as Swiss Arabian's product page has them (owner 2027-01-02): the hand-picked "You may also like"
  // and "More from <collection>", each with its own "View all"; a product in the first is not repeated in the second.
  const alsoLike = page.youMayAlsoLike.slice(0, 8);
  const moreFrom = useMemo(() => {
    const seen = new Set(page.youMayAlsoLike.map((p) => p.id));
    return page.related.filter((p) => !seen.has(p.id)).slice(0, 8);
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
            zoneCode={page.zoneCode}
          />
        </div>
      </div>
      <div className="v2-d1 sv2k">
        <PdpReviews key={detail?.id ?? product.id} productId={detail?.id ?? product.id} productTitle={product.title} reviews={page.pdpReviews} />
        {detail?.id ? <PdpCompanions productId={detail.id} marketCode={page.zoneCode} money={money} omitGroupIds={alsoLike.length ? ["also"] : []} /> : null}
      </div>
      <V2Rail id="v2-also" title={t("shopV2.moreTitle")} href={`/collections/${MERCH_RAIL_SLUGS.pdpAlsoLike}`} products={alsoLike} />
      {collection ? (
        <V2Rail
          id="v2-more"
          title={t("shopV2.moreFrom", { collection: collectionHeadingName(collection.name) })}
          href={`/collections/${collection.slug}`}
          products={moreFrom}
        />
      ) : null}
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
  const thumbs = useRef<HTMLDivElement>(null);
  // The chosen photo's thumbnail stays in view in its scrolling column (or row), never scrolling the page.
  useEffect(() => {
    const box = thumbs.current;
    const el = box?.querySelector<HTMLElement>(`[data-k="${i}"]`);
    if (!box || !el) return;
    const vertical = box.scrollHeight > box.clientHeight + 1;
    if (vertical) {
      const top = el.offsetTop - box.offsetTop;
      if (top < box.scrollTop) box.scrollTo({ top, behavior: "smooth" });
      else if (top + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTo({ top: top + el.offsetHeight - box.clientHeight, behavior: "smooth" });
    } else {
      const left = el.offsetLeft - box.offsetLeft;
      if (left < box.scrollLeft || left + el.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollTo({ left: left - 8, behavior: "smooth" });
    }
  }, [i]);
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
        // Laptops: the thumbnails in a column exactly as tall as the photo, scrolling inside it, with a chevron at
        // its foot for the next photo (as Swiss Arabian's product page; owner 2027-01-02). Phones: a row under it.
        <div className="v2-gal-side">
          <div ref={thumbs} className="v2-gal-th">
            {images.map((src, k) => (
              <button key={src} type="button" data-k={k} className={k === i ? "on" : undefined} aria-label={t("shopV2.showPhoto", { index: k + 1 })} aria-pressed={k === i} onClick={() => setAt(k)}>
                <MediaImage src={src} alt="" fill sizes="80px" onError={() => onImageError(src)} />
              </button>
            ))}
          </div>
          <button type="button" className="v2-gal-more" aria-label={t("product.next")} onClick={() => setAt((i + 1) % n)}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>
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
  /** The market, for the same fragrance's other bottles and sizes. */
  zoneCode?: string | null;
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
  zoneCode,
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
  const deliveryNow = perks.filter((perk) => perk.kind === "days" || perk.kind === "free");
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
      {/* The market's badge rule ("New", "Best seller", admin UAE-G645) beside the name, as Ounass's label. */}
      <div className="v2-pnrow">
        <h1 id="product-name" className="v2-pn">{product.title}</h1>
        {product.merchBadge ? <span className="v2-badge">{shared(PRODUCT_BADGE_LABEL[product.merchBadge])}</span> : null}
      </div>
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

      {displayPrice && !displayPrice.pending && displayPrice.now > 0 && !purchase.needsAlert ? (
        <div className="v2-inst">
          <PdpInstalments price={displayPrice.now} currency={displayPrice.currency} money={money} />
        </div>
      ) : null}

      {/* The same fragrance's other bottles and sizes, as on Swiss Arabian (UAE-G168): shown once the brand links them. */}
      {zoneCode ? <PdpOtherBottles productId={product.id} zoneCode={zoneCode} classes={V2_BOTTLE_CLASSES} /> : null}
      {/* Before Add to bag: when it arrives and the free delivery threshold (owner 2027-01-02, as Ounass's shipping
          line); the Delivery & returns tab keeps the full list with returns. */}
      {deliveryNow.length ? <DeliveryPerksList perks={deliveryNow} money={money} v2 className="v2-perks-top" /> : null}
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
      {/* Description, notes, details and delivery in one tabbed box after Add to bag (owner 2027-01-02, as Ounass). */}
      <V2InfoTabs
        tabs={[
          description ? { key: "description", label: t("product.description"), body: <p className="v2-desc">{description}</p> } : null,
          rows.length
            ? {
                key: "notes",
                label: t("product.fragranceNotes"),
                body: (
                  <dl className="v2-notes">
                    {rows.map((row) => (
                      <div key={row.layer}>
                        <dt>{layerLabel[row.layer]}</dt>
                        <dd>{row.notes.join(", ")}</dd>
                      </div>
                    ))}
                  </dl>
                ),
              }
            : null,
          moreDetails.length
            ? {
                key: "details",
                label: t("shopV2.details"),
                body: (
                  <dl className="v2-dl">
                    <MoreDetailsRows fields={moreDetails} words={words} classes={V2_MORE_DETAILS_CLASSES} />
                  </dl>
                ),
              }
            : null,
          perks.length ? { key: "delivery", label: t("shopV2.deliveryReturns"), body: <DeliveryPerksList perks={perks} money={money} v2 /> } : null,
        ]}
      />
      {/* No "Need help? Call / WhatsApp" row on v2 (owner 2027-01-02): the product code only. */}
      {product.sku ? (
        <div className="v2-help">
          <p className="v2-code">{shared("pdp.composition.code", { code: product.sku })}</p>
        </div>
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
