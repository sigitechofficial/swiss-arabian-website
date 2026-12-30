import { getStoredCartId } from "@/features/cart/utils/guestToken";
import { track, trackingMode } from "./tracker";

/**
 * Named browser events. Names are the ones the platform already accepts (see the registry): the
 * catalog's `product_viewed` is stored as `catalog_product_viewed`, and so on.
 */
export type ProductRef = {
  productId?: string | null;
  variantId?: string | null;
  sku?: string | null;
  currencyCode?: string | null;
};

export type CartLineRef = ProductRef & { quantity: number; cartId?: string | null };

export function trackPageViewed(pathname: string): void {
  track("page_viewed", {}, { dedupeKey: pathname });
}

/**
 * Which "view" event a route is, if any. Product pages are not here: they report the product itself
 * (`trackProductViewed`) once its data has loaded. `path` is the route without a language prefix.
 */
export function viewEventForPath(path: string): "home" | "list" | "cart" | "checkout" | null {
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return "home";
  if (parts[0] === "products" && parts.length === 1) return "list";
  if (parts[0] === "search" || parts[0] === "collections") return "list";
  if (parts[0] === "cart" && parts.length === 1) return "cart";
  if (parts[0] === "checkout") {
    if (parts[1] === "payment" && (parts[2] === "success" || parts[2] === "cancel")) return null;
    return "checkout";
  }
  return null;
}

/** Sends the home, list, cart or checkout view for a route. Does nothing for other routes. */
export function trackRouteView(path: string): void {
  const view = viewEventForPath(path);
  if (view === "home") trackHomeViewed();
  else if (view === "list") trackListingViewed();
  else if (view === "cart") trackCartViewed();
  else if (view === "checkout") trackCheckoutViewed();
}

export function trackHomeViewed(): void {
  track("homepage_viewed", {}, { dedupeKey: "home" });
}

export function trackListingViewed(): void {
  track("catalog_product_list_viewed", {}, { dedupeKey: "list" });
}

export function trackProductViewed(product: ProductRef): void {
  track(
    "catalog_product_viewed",
    {
      productId: product.productId,
      variantId: product.variantId,
      sku: product.sku,
      currencyCode: product.currencyCode,
    },
    { dedupeKey: product.productId ?? product.sku ?? "" },
  );
}

export function trackCartItemAdded(item: CartLineRef): void {
  track("cart_item_added", {
    productId: item.productId,
    variantId: item.variantId,
    sku: item.sku,
    currencyCode: item.currencyCode,
    cartId: item.cartId ?? getStoredCartId(),
    quantity: item.quantity,
  });
}

export function trackCartItemRemoved(item: CartLineRef): void {
  track("cart_item_removed", {
    productId: item.productId,
    variantId: item.variantId,
    sku: item.sku,
    currencyCode: item.currencyCode,
    cartId: item.cartId ?? getStoredCartId(),
    quantity: item.quantity,
  });
}

export function trackCartViewed(): void {
  track("cart_viewed", {}, { dedupeKey: "cart" });
}

export function trackCheckoutViewed(): void {
  track("checkout_viewed", {}, { dedupeKey: "checkout" });
}

/**
 * A checkout exists for this bag. Carries the checkout and cart ids, which is how the checkout
 * recovery journey finds an abandoned checkout. Sent from the browser, not the server, so it is
 * only recorded when the shopper allowed analytics.
 */
export function trackCheckoutStarted(checkoutId: string, cartId: string | null | undefined): void {
  track("checkout_started", { checkoutId, cartId: cartId ?? getStoredCartId() }, { dedupeKey: checkoutId });
}

export function trackEngagementThreshold(seconds: number): void {
  track("engagement_threshold_reached", { dwellSeconds: seconds });
}

export function trackScrollDepth(percent: number): void {
  track("scroll_depth_reached", { scrollDepthPercent: percent }, { dedupeKey: String(percent) });
}

const PAGE_PAGES = new Set([
  "pages",
  "policies",
  "contact",
  "faq",
  "our-story",
  "return-terms",
  "gift-box",
  "gift-cards",
  "store-locator",
  "reviews",
  "lp",
]);
const CHECKOUT_PAGES = new Set(["checkout", "order-confirmation", "payments"]);
// Shopify's customers/* templates (sign-in included) are one page type here: Account.
const ACCOUNT_PAGES = new Set(["account", "login", "register", "forgot-password", "reset-password", "verify"]);
// Blog lists under the blog (Shopify's blog template): by page, author, tag or topic.
const BLOG_LISTS = new Set(["p", "author", "tag", "topic"]);

/**
 * Shopify's page type for the web performance reports (Index, Product, Collection, …). `path` is
 * the route without a language prefix. These are report labels, not shopper wording.
 */
export function pageTypeForPath(path: string): string {
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return "Index";
  const [first, second] = parts;
  if (first === "products") return second && second !== "p" ? "Product" : "Collection";
  if (first === "collections") return second ? "Collection" : "List collections";
  if (first === "categories") return "Collection";
  if (first === "cart") return "Cart";
  if (first === "search") return "Search";
  if (first === "blog") return second && !BLOG_LISTS.has(second) ? "Article" : "Blog";
  // An offer's page lists the products it covers, as a collection does.
  if (first === "offers") return second ? "Collection" : "Other";
  // Subscription plans are shown like products; their checkout is a checkout.
  if (first === "subscriptions") return parts[2] === "checkout" ? "Checkout" : second ? "Product" : "List collections";
  if (PAGE_PAGES.has(first)) return "Page";
  if (CHECKOUT_PAGES.has(first)) return "Checkout";
  if (ACCOUNT_PAGES.has(first)) return "Account";
  return "Other";
}

// Pages this document showed as "not found" (the route's not-found view), by path without a language
// prefix: Shopify files their page loads under the page type "404", whatever the address looks like.
const notFoundPaths = new Set<string>();

/** The not-found view is showing for `path` (without a language prefix): its page type is "404". */
export function markPageNotFound(path: string): void {
  notFoundPaths.add(path);
}

/** The page type of a page load: "404" when the page was not found, else from its route. */
export function pageTypeForLoad(path: string): string {
  return notFoundPaths.has(path) ? "404" : pageTypeForPath(path);
}

/** The web performance metrics Shopify reports on: the Core Web Vitals and FCP / TTFB. */
export const REPORTED_WEB_VITALS = new Set(["LCP", "INP", "CLS", "FCP", "TTFB"]);

export type WebVitalMetric = {
  id: string;
  name: string;
  value: number;
  rating?: string;
  navigationType?: string;
  /** The element behind LCP, INP or CLS: web-vitals' short CSS selector, never the element's text. */
  target?: string;
};

/** The longest target selector sent (web-vitals' own selectors stop at 100 characters). */
const TARGET_MAX_LENGTH = 100;
// Tag, #id, .class, ">" and Tailwind's class characters; no spaces, quotes or "@" (never text).
const TARGET_SELECTOR = /^[A-Za-z0-9#.>_:\-[\]()%/!,=+*]+$/;

/** A target selector as sent: cut to 100 characters, dropped when it is not a plain selector. */
export function webVitalTargetSelector(target: string | undefined): string | undefined {
  const selector = target?.trim().slice(0, TARGET_MAX_LENGTH);
  if (!selector || !TARGET_SELECTOR.test(selector) || /\d{7,}/.test(selector)) return undefined;
  return selector;
}

// Next can report a metric more than once, even under a new id (development re-mounts, a callback
// registered again). Each metric is measured once per page load, so its first report is recorded.
// A page load is the document's first load, or each time the browser shows it again from its
// back/forward cache (web-vitals then measures it again, `navigationType: "back-forward-cache"`, as
// CrUX counts it): the key carries which of those it is. In-site page changes (Next.js client
// navigations) are not page loads and are not measured (see the reports' note).
const sentWebVitals = new Set<string>();
let pageRestores = 0;
if (typeof window !== "undefined") {
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) pageRestores += 1;
  });
}

/** Which page load of this document a metric belongs to: 0 = the load, n = the n-th cache restore. */
function pageLoadIndex(metric: WebVitalMetric): number {
  return metric.navigationType === "back-forward-cache" ? Math.max(1, pageRestores) : 0;
}

// UAE-G1389: which measurements belong to one page load. A random word per page load, held in this page's memory only
// (no cookie, no storage), so no two pages and no two visits share one. The backend joins the measurements with it
// and does not keep it.
const pageLoadWords = new Map<number, string>();
function pageLoadWord(index: number): string {
  let word = pageLoadWords.get(index);
  if (!word) {
    // Letters only: a run of digits could be taken for a phone number and refused.
    const random = new Uint8Array(16);
    crypto.getRandomValues(random);
    word = Array.from(random, (n) => String.fromCharCode(97 + (n % 26))).join("");
    pageLoadWords.set(index, word);
  }
  return word;
}

/**
 * One web performance metric of a page load (Largest Contentful Paint, Interaction to Next Paint,
 * Cumulative Layout Shift, First Contentful Paint, Time to First Byte). `path` is the page that load
 * showed (without a language prefix).
 */
export function trackWebVital(metric: WebVitalMetric, path: string): void {
  if (!REPORTED_WEB_VITALS.has(metric.name) || !Number.isFinite(metric.value)) return;
  const load = pageLoadIndex(metric);
  const once = `${metric.name}:${load}`;
  if (sentWebVitals.has(once)) return;
  const value =
    metric.name === "CLS" ? Math.round(metric.value * 10_000) / 10_000 : Math.round(metric.value);
  const sent = track(
    "web_vital_recorded",
    {
      metric: metric.name,
      value,
      rating: metric.rating,
      navigationType: metric.navigationType,
      target: webVitalTargetSelector(metric.target),
      pageType: pageTypeForLoad(path),
      pagePath: path,
      pageLoad: pageLoadWord(load),
    },
    { dedupeKey: once },
  );
  if (sent) sentWebVitals.add(once);
}

/** A product shown in a recommendation section ("You may also like", companions, the bag drawer). */
export type RecommendedProduct = {
  id?: string | null;
  variantId?: string | null;
  sku?: string | null;
  slug?: string | null;
  /** The "Don't miss this" rail source (pinned, together, addon), when the card has one (QA-70). */
  railSource?: string | null;
};

function recommendationProperties(surface: string, product: RecommendedProduct, position: number) {
  return {
    productId: product.id,
    variantId: product.variantId,
    sku: product.sku,
    surface,
    position,
    ...(product.railSource ? { railSource: product.railSource } : {}),
  };
}

// A section that renders again (new data, new order) does not show its products again.
const shownRecommendations = new Set<string>();

/** The shopper saw this recommended product (its section came into view), once per page. */
export function trackRecommendationImpression(
  surface: string,
  product: RecommendedProduct,
  position: number,
): void {
  const page = typeof window === "undefined" ? "" : window.location.pathname;
  const once = `${page}|${surface}|${product.id ?? product.slug ?? position}`;
  if (shownRecommendations.has(once)) return;
  const sent = track("product_recommendation_impression", recommendationProperties(surface, product, position), {
    dedupeKey: `${surface}:${product.id ?? product.slug ?? position}`,
  });
  if (sent) shownRecommendations.add(once);
}

// The offer on the thank-you page, once per order in this tab.
const shownOrderOffers = new Set<string>();
const orderOfferKey = (orderId: string) => `add_on_offer_seen:${orderId}`;

/**
 * The shopper saw the offer of the order just placed (it came into view): once per order, also after a reload. The
 * order and the products are what the server counts by (once per order, on every device); it keeps them beside the
 * order and takes them out of the visit's event.
 */
export function trackOrderAddOnOfferViewed(orderId: string, productIds: readonly string[]): void {
  if (shownOrderOffers.has(orderId)) return;
  // Without a yes to analytics nothing is stored, so a reload counts as seen again.
  const remembers = trackingMode() === "IDENTIFIED";
  try {
    if (remembers && sessionStorage.getItem(orderOfferKey(orderId))) return;
  } catch {
    // Storage is closed in this browser: once per page load then.
  }
  if (!track("order_add_on_offer_viewed", { orderId, productIds: productIds.join(","), resultCount: productIds.length }, { dedupeKey: orderId })) return;
  shownOrderOffers.add(orderId);
  try {
    if (remembers) sessionStorage.setItem(orderOfferKey(orderId), "1");
  } catch {
    // As above.
  }
}

/** Tests only. */
export function resetOrderOfferEventsForTests(): void {
  shownOrderOffers.clear();
}

/** Tests only. */
export function resetWebVitalsForTests(): void {
  sentWebVitals.clear();
  notFoundPaths.clear();
  pageRestores = 0;
}

/** Tests only. */
export function resetRecommendationEventsForTests(): void {
  shownRecommendations.clear();
  sentWebVitals.clear();
}

/** The shopper clicked a recommended product (its page, add to bag, or select). */
export function trackRecommendationClicked(
  surface: string,
  product: RecommendedProduct,
  position: number,
): void {
  track("product_recommendation_clicked", recommendationProperties(surface, product, position), {
    dedupeKey: `${surface}:${product.id ?? product.slug ?? position}`,
  });
}

/**
 * The search page showed results for a search (Shopify search reports). `searchId` ties the clicks
 * on its results to it. The words are kept only where the platform is set to keep them, and only
 * for shoppers who allowed analytics.
 */
export function trackSearchResultsViewed(searchId: string, searchTerm: string, resultCount: number): void {
  track("search_results_viewed", { searchId, searchTerm, resultCount }, { dedupeKey: searchId });
}

/** The shopper clicked one of a search's results (its page, add to bag, or wishlist). */
export function trackSearchResultClicked(searchId: string, product: RecommendedProduct, position: number): void {
  track(
    "search_result_clicked",
    { searchId, productId: product.id, variantId: product.variantId, sku: product.sku, position },
    { dedupeKey: `${searchId}:${product.id ?? product.slug ?? position}` },
  );
}

/**
 * A price gave up waiting for the shopper's discount answer and showed the list price (UAE-G1279):
 * the Master Event Catalog's `api_latency_threshold_breached`, one per batch of prices, so the team
 * sees how often the limit is met in real use.
 */
export function trackPromoAnswerTimeout(waitingProducts: number, thresholdMs: number): void {
  track("api_latency_threshold_breached", {
    endpoint: "storefront.promotions.discovery",
    thresholdMs,
    outcome: "list_price_shown",
    waitingProducts,
  });
}
