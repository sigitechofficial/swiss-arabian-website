import { hasConsent } from "@/lib/consent/consent";
import { readInsiderPageContext } from "@/lib/insiderPageContext";
import { roundAmount } from "@/lib/analytics/adPixel";
import { trackCartItemAdded, trackCartItemRemoved } from "@/lib/analytics/siteEvents";

declare global {
  interface Window {
    /**
     * Set by the root layout's Insider boot script, which is only rendered when
     * Insider's website tag is on for this address's market (ADR-005 phase E).
     */
    __SA_INSIDER_ON__?: boolean;
    InsiderQueue?: Array<Record<string, unknown>>;
    /** Pathname already flushed with type+init in <head> (before ins.js). */
    __SA_INSIDER_HEAD_PATH__?: string;
    /** Head already pushed user/currency/language/cart (PDP skips page+init). */
    __SA_INSIDER_HEAD_CONTEXT__?: boolean;
    /** Access token present — React must flush user+page+init after /me. */
    __SA_INSIDER_WAIT_AUTH__?: boolean;
    Insider?: {
      initialized?: boolean;
      identify?: (user: Record<string, unknown>) => void;
      track?: {
        setUser: (user: Record<string, unknown>) => void;
        setItem: (item: Record<string, unknown>) => void;
        addItem: (item: Record<string, unknown>) => void;
        removeItem: (item: Record<string, unknown>) => void;
        purchase: (data: Record<string, unknown>) => void;
        logout: () => void;
      };
      eventBuffer?: { name: string; buffer: unknown[] };
    };
  }
}

type InsiderCall = () => void;

const pending: InsiderCall[] = [];
let sdkReady = false;
/** Survives React Strict Mode remounts — one page type + init per path. */
let flushedPath: string | undefined;

const INSIDER_UUID_KEY = "sa_insider_uuid";
const INSIDER_USER_KEY = "sa_insider_user";

/**
 * Insider was started on this page with the shopper's marketing consent (ins.js loaded or being
 * loaded), and the visitor id it was given. Kept in memory because the cookie banner removes the
 * stored id the moment marketing is refused, before Insider can be told (UAE-G597).
 */
let startedForVisitor: { uuid: string | null } | null = null;

function rememberVisitor(uuid?: string | null): void {
  if (!startedForVisitor) return;
  if (uuid) {
    startedForVisitor.uuid = uuid;
    return;
  }
  try {
    const stored = localStorage.getItem(INSIDER_UUID_KEY);
    if (stored) startedForVisitor.uuid = stored;
  } catch {
    // storage blocked: Insider keeps its own visitor cookie
  }
}

/** The page's language for Insider (`ar_AE`, `en_KW`…), from the layout; empty when unknown. */
function pageLanguage(): string {
  return readInsiderPageContext()?.language ?? "";
}

/** Insider's tag is on for this page (the server rendered its boot script). */
function envAllows(): boolean {
  // The switchboard turned Insider's tag on for this address's market (the head script sets the
  // flag), and Insider is a marketing tool: nothing is queued, stored or sent until the shopper
  // allowed marketing in the cookie banner. ins.js itself is only loaded after that.
  return (
    typeof window !== "undefined" && window.__SA_INSIDER_ON__ === true && hasConsent("marketing")
  );
}

function hasRealSdk(): boolean {
  return typeof window !== "undefined" && typeof window.Insider === "object";
}

function queue(): NonNullable<Window["InsiderQueue"]> {
  // Without marketing consent, calls land in a throwaway array: never read, never sent.
  if (!envAllows()) return [];
  window.InsiderQueue = window.InsiderQueue || [];
  return window.InsiderQueue;
}

function normalizeInsiderPath(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

/** Same array instance — InOne testers hook the head-created InsiderQueue. */
function resetInsiderQueueInPlace(): void {
  if (typeof window === "undefined") return;
  const existing = window.InsiderQueue;
  if (Array.isArray(existing)) {
    existing.length = 0;
    return;
  }
  window.InsiderQueue = [];
}

function queueHasInit(): boolean {
  const rows = window.InsiderQueue;
  if (!Array.isArray(rows)) return false;
  return rows.some((row) => row?.type === "init");
}

/** True when <head> already pushed this route's page type + init before ins.js. */
export function consumeHeadInsiderInit(pathname: string): boolean {
  if (typeof window === "undefined") return false;
  const path = normalizeInsiderPath(pathname);
  const head = window.__SA_INSIDER_HEAD_PATH__;
  if (!head || normalizeInsiderPath(head) !== path) return false;
  window.__SA_INSIDER_HEAD_PATH__ = undefined;
  return true;
}

/**
 * First caller for this pathname may flush page type + init.
 * Later callers (Strict Mode, cart-line rerenders) must not push another init.
 * Replaces must stay in-place so testers still see React's init on the
 * array created in <head>. If head claimed init but the queue no longer
 * has it (ins.js drained, or WAIT_AUTH never inited), React flushes once.
 */
export function beginInsiderRouteFlush(pathname: string): boolean {
  if (typeof window === "undefined") return false;
  const path = normalizeInsiderPath(pathname);
  if (window.__SA_INSIDER_WAIT_AUTH__) {
    window.__SA_INSIDER_WAIT_AUTH__ = false;
    flushedPath = path;
    resetInsiderQueueInPlace();
    return true;
  }
  if (consumeHeadInsiderInit(path)) {
    flushedPath = path;
    if (queueHasInit()) return false;
    resetInsiderQueueInPlace();
    return true;
  }
  if (flushedPath === path) return false;
  flushedPath = path;
  resetInsiderQueueInPlace();
  return true;
}

export function resetInsiderRouteFlushForTests(): void {
  flushedPath = undefined;
  if (typeof window !== "undefined") {
    window.__SA_INSIDER_WAIT_AUTH__ = false;
    window.__SA_INSIDER_HEAD_PATH__ = undefined;
  }
}

export function getOrCreateInsiderUuid(): string {
  if (typeof window === "undefined") return "anon";
  if (!envAllows()) return "anon";
  try {
    const existing = localStorage.getItem(INSIDER_UUID_KEY);
    if (existing) {
      rememberVisitor(existing);
      return existing;
    }
    const created =
      window.crypto?.randomUUID?.() ?? `anon-${Date.now().toString(16)}`;
    localStorage.setItem(INSIDER_UUID_KEY, created);
    rememberVisitor(created);
    return created;
  } catch {
    return `anon-${Date.now().toString(16)}`;
  }
}

function persistInsiderUserValue(value: Record<string, unknown>): void {
  if (typeof window === "undefined" || !envAllows()) return;
  try {
    localStorage.setItem(INSIDER_USER_KEY, JSON.stringify(value));
    if (typeof value.uuid === "string" && value.uuid) {
      localStorage.setItem(INSIDER_UUID_KEY, value.uuid);
      rememberVisitor(value.uuid);
    }
  } catch {
    // ignore
  }
}

function readStoredInsiderUserValue(): Record<string, unknown> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(INSIDER_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || !parsed.uuid) return null;
    return parsed;
  } catch {
    return null;
  }
}

function clearStoredInsiderUser(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(INSIDER_USER_KEY);
  } catch {
    // ignore
  }
}

declare global {
  interface Window {
    /** Defined by the <head> boot script: queues context + page type and loads ins.js. */
    __saInsiderBoot?: () => void;
    /** Set once the boot script ran on this page. */
    __saInsiderBooted?: boolean;
  }
}

/**
 * The shopper just allowed marketing: start Insider on this page the same way the <head> script
 * does on a page load (context, page type, init, then ins.js), then replay anything queued.
 * Nothing from before the choice is sent: the queue is emptied first.
 */
export function activateInsiderAfterConsent(): void {
  if (typeof window === "undefined" || !envAllows()) return;
  resetInsiderQueueInPlace();
  window.__saInsiderBoot?.();
  startInsiderSdk();
}

/** After ins.js loads, replay identify/track calls that fired first. */
export function startInsiderSdk(): void {
  if (typeof window === "undefined" || !envAllows()) return;
  startedForVisitor = startedForVisitor ?? { uuid: null };
  rememberVisitor();
  waitUntilInitialized(flushInsiderQueue);
}

/**
 * The shopper withdrew marketing consent on a page where Insider already ran (UAE-G597).
 * ins.js cannot be unloaded, so Insider is told with its documented opt-out: a `user` row with
 * `gdpr_optin: false`, then `init` (Insider sends the user data of the last `user` row on `init`).
 * With it Insider shows no campaign and sends no message to this visitor. Our own calls stop at
 * once (queued ones are dropped), and the next consent starts a fresh route flush.
 *
 * Runs at the moment of the choice (the consent change event), before the cookie banner reloads
 * the page; another open tab gets it from the storage event. Nothing is sent when Insider never
 * started on this page.
 */
export function withdrawInsiderConsent(): void {
  if (typeof window === "undefined") return;
  pending.length = 0;
  sdkReady = false;
  flushedPath = undefined;
  const started = startedForVisitor;
  startedForVisitor = null;
  if (!started || window.__SA_INSIDER_ON__ !== true) return;
  const value: Record<string, unknown> = { gdpr_optin: false };
  if (started.uuid) value.uuid = started.uuid;
  // Straight onto the live queue: the consent check in `queue()` would drop it now.
  window.InsiderQueue = window.InsiderQueue || [];
  window.InsiderQueue.push({ type: "user", value });
  window.InsiderQueue.push({ type: "init" });
}

/** For tests: forget that Insider started on this page. */
export function resetInsiderConsentStateForTests(): void {
  startedForVisitor = null;
  pending.length = 0;
  sdkReady = false;
}

function waitUntilInitialized(done: () => void): void {
  const deadline = Date.now() + 4000;
  const tick = () => {
    if (window.Insider?.initialized === true) {
      done();
      return;
    }
    if (Date.now() > deadline) {
      if (process.env.NODE_ENV !== "production") {
        const partnerHost =
          (
            window.Insider as
              | { partner?: { site?: { host?: string } } }
              | undefined
          )?.partner?.site?.host ?? "(unknown)";
        console.warn(
          `[Insider] SDK did not initialize on ${window.location.host}. Partner site host is ${partnerHost}. Events will not send until this page is opened on that host (or that host is added in Insider InOne → site / multi-domains). Watch for: "API Init failed. Check site information."`,
        );
      }
      done();
      return;
    }
    window.setTimeout(tick, 50);
  };
  tick();
}

/** Replay queued events after ins.js finishes loading. */
export function flushInsiderQueue(): void {
  if (typeof window === "undefined" || !envAllows()) return;
  if (!hasRealSdk()) return;
  sdkReady = true;
  const queued = pending.splice(0);
  for (const call of queued) {
    try {
      call();
    } catch {
      // Insider must never break app flow
    }
  }
}

function runWhenReady(call: InsiderCall): void {
  if (typeof window === "undefined" || !envAllows()) return;
  if (sdkReady || hasRealSdk()) {
    sdkReady = true;
    try {
      call();
    } catch {
      // silent
    }
    return;
  }
  pending.push(call);
}

export type InsiderIdentifyUser = {
  uuid: string;
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  zoneCode?: string | null;
};

export type InsiderProductPayload = {
  id: string;
  sku: string;
  name: string;
  price: number;
  currency: string;
  imageUrl?: string | null;
  productUrl?: string;
  category?: string | null;
  brand?: string | null;
  stock?: number;
  color?: string;
  size?: string;
  groupcode?: string;
};

export type InsiderCartItemPayload = InsiderProductPayload & {
  quantity: number;
};

export type InsiderCartSnapshot = {
  /** Full cart amount, including shipping and tax. */
  total: number;
  /** Delivery fee. Sent only on the cart object, never on line items. */
  shippingCost?: number;
  items: InsiderCartItemPayload[];
};

export type InsiderPurchaseLineInput = {
  sku: string;
  productId?: string | null;
  variantId?: string | null;
  productName?: string | null;
  variantName?: string | null;
  quantity: string | number;
  unitPrice: string | number;
  /** The line after its offers (older APIs: absent). */
  discountedAmount?: string | number | null;
  imageUrl?: string | null;
};

export type InsiderPurchaseOrderInput = {
  orderId: string;
  total: string | number;
  shipping?: string | number;
  lines: InsiderPurchaseLineInput[];
};

/** Web SDK purchase `value` — order_id, total, quantity, items[] (array). */
export type InsiderPurchaseValue = {
  order_id: string;
  total: number;
  quantity: number;
  items: Record<string, unknown>[];
  shipping_cost?: number;
};

export function toInsiderPurchaseValueFromOrder(order: {
  orderId: string;
  orderNumber?: string | null;
  totals?: { total?: string; shipping?: string } | null;
  lines?: InsiderPurchaseLineInput[] | null;
}): InsiderPurchaseValue {
  return toInsiderPurchaseValue({
    orderId: order.orderNumber || order.orderId,
    total: order.totals?.total ?? 0,
    shipping: order.totals?.shipping,
    lines: order.lines ?? [],
  });
}

export function toInsiderPurchaseValue(
  order: InsiderPurchaseOrderInput,
): InsiderPurchaseValue {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const items = order.lines.map((line) => {
    const qty = Number.parseInt(String(line.quantity), 10);
    const quantity = Number.isFinite(qty) && qty > 0 ? qty : 1;
    const price = Number(line.unitPrice);
    const unitPrice = Number.isFinite(price) ? price : 0;
    // After the offers, as the server's own purchase event sends it.
    const salePrice =
      line.discountedAmount == null ? unitPrice : roundAmount(Number(line.discountedAmount) / quantity);
    const id = line.variantId || line.productId || line.sku;
    return {
      id,
      name: line.productName?.trim() || line.sku,
      taxonomy: ["Shop"],
      unit_price: unitPrice,
      unit_sale_price: salePrice,
      quantity,
      url: origin ? `${origin}/products/${encodeURIComponent(line.sku)}` : "",
      product_image_url: line.imageUrl ?? "",
    };
  });
  const quantity = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0,
  );
  const total = Number(order.total);
  const shipping = Number(order.shipping);
  const value: InsiderPurchaseValue = {
    order_id: order.orderId,
    total: Number.isFinite(total) ? total : 0,
    quantity,
    items,
  };
  if (Number.isFinite(shipping) && shipping > 0) {
    value.shipping_cost = shipping;
  }
  return value;
}

export type InsiderListingPage = {
  breadcrumb?: string | string[] | null;
};

function listingBreadcrumb(page?: InsiderListingPage): string[] {
  const raw = page?.breadcrumb;
  if (Array.isArray(raw)) {
    const parts = raw.map((part) => part.trim()).filter(Boolean);
    return parts.length ? parts : ["Shop"];
  }
  const single = raw?.trim();
  return single ? [single] : ["Shop"];
}

function productUrl(product: InsiderProductPayload): string {
  return (
    product.productUrl ??
    (typeof window !== "undefined" ? window.location.href : "")
  );
}

/** Web SDK product object — same fields for type:'product' and type:'add_to_cart'. */
function productQueueValue(
  product: InsiderProductPayload,
  quantity?: number,
): Record<string, unknown> {
  const value: Record<string, unknown> = {
    id: product.id,
    name: product.name,
    taxonomy: product.category?.trim() ? [product.category.trim()] : ["Shop"],
    unit_price: product.price,
    unit_sale_price: product.price,
    url: productUrl(product),
    product_image_url: product.imageUrl ?? "",
  };
  if (typeof quantity === "number") value.quantity = quantity;
  if (typeof product.stock === "number") value.stock = product.stock;
  if (product.color?.trim()) value.color = product.color.trim();
  if (product.size?.trim()) value.size = product.size.trim();
  if (product.groupcode?.trim()) value.groupcode = product.groupcode.trim();
  return value;
}

function userQueueValue(user?: InsiderIdentifyUser | null): Record<string, unknown> {
  const value: Record<string, unknown> = {
    uuid: user?.uuid || getOrCreateInsiderUuid(),
    gdpr_optin: true,
  };
  const language = pageLanguage();
  if (language) value.language = language;
  const email = user?.email?.trim();
  if (email) value.email = email;
  const phone = user?.phone?.trim();
  if (phone) value.phone_number = phone;
  const name = user?.firstName?.trim();
  if (name) value.name = name;
  const surname = user?.lastName?.trim();
  if (surname) value.surname = surname;
  return value;
}

function cartQueueValue(cart: InsiderCartSnapshot): Record<string, unknown> {
  const shipping = Number(cart.shippingCost);
  return {
    total: cart.total,
    shipping_cost: Number.isFinite(shipping) && shipping > 0 ? shipping : 0,
    items: cart.items.map((item) => {
      const value = productQueueValue(item, item.quantity);
      if (typeof value.stock !== "number") value.stock = 0;
      if (typeof value.color !== "string") value.color = "";
      return value;
    }),
  };
}

/** Update the basket already queued for this page. Does not push another init. */
export function syncInsiderCart(cart: InsiderCartSnapshot): void {
  if (typeof window === "undefined" || !envAllows()) return;
  const rows = queue();
  const entry = { type: "cart" as const, value: cartQueueValue(cart) };
  const index = rows.findIndex((row) => row.type === "cart");
  if (index >= 0) {
    rows[index] = entry;
    return;
  }
  const initAt = rows.findIndex((row) => row.type === "init");
  if (initAt >= 0) rows.splice(initAt, 0, entry);
  else rows.push(entry);
}

/**
 * User + currency + language. Must land in InsiderQueue *before* page type + init.
 * Language is both a user attribute and a `type: "language"` row (the page's, e.g. `ar_AE`).
 * `type: "cart"` is the cart page type, not basket context — only the cart route sends it.
 */
export function pushInsiderUserContext(input?: {
  user?: InsiderIdentifyUser | null;
  cart?: InsiderCartSnapshot | null;
  currency?: string | null;
  /** Omit type:cart. Required on every page except /cart — it registers a cart page view. */
  skipCart?: boolean;
}): void {
  runWhenReady(() => {
    const cart = input?.cart ?? { total: 0, items: [] };
    // The market's currency, never a default from another market: left out when unknown.
    const currency =
      input?.currency?.trim() ||
      cart.items.find((item) => item.currency)?.currency ||
      readInsiderPageContext()?.currency ||
      null;
    const userValue = input?.user
      ? userQueueValue(input.user)
      : (readStoredInsiderUserValue() ?? userQueueValue(null));
    // The language of this page, not the one stored when the shopper was last identified.
    const language = pageLanguage();
    if (language) userValue.language = language;
    if (input?.user) persistInsiderUserValue(userValue);
    queue().push({ type: "user", value: userValue });
    if (currency) queue().push({ type: "currency", value: currency });
    if (language) queue().push({ type: "language", value: language });
    if (input?.skipCart !== true) {
      queue().push({
        type: "cart",
        value: cartQueueValue(cart),
      });
    }
  });
}

/**
 * Persist logged-in identifiers for the next hard reload (head script).
 * Do not push `user` after `init` — InOne rejects that on Home when the
 * session bootstrap (`/me`) finishes after the first page flush.
 */
export function insiderIdentify(user: InsiderIdentifyUser): void {
  persistInsiderUserValue(userQueueValue(user));
}

function pushPage(type: string, value?: Record<string, unknown>): void {
  runWhenReady(() => {
    if (value) queue().push({ type, value });
    else queue().push({ type });
    queue().push({ type: "init" });
  });
}

/** Last push on the cart route, where type:cart is already the page type. */
export function insiderInit(): void {
  runWhenReady(() => {
    queue().push({ type: "init" });
  });
}

/** Home — `home_page_view`. */
export function insiderHomePage(): void {
  pushPage("home");
}

/** Listing / collection / search PLP — `listing_page_view`. Partner schema: breadcrumb[]. */
export function insiderListingPage(page?: InsiderListingPage): void {
  pushPage("category", { breadcrumb: listingBreadcrumb(page) });
}

/** Cart page — `cart_page_view`. Must include the current line items. */
export function insiderCartPage(cart: InsiderCartSnapshot): void {
  pushPage("cart", cartQueueValue(cart));
}

/**
 * Checkout flow — documented Web SDK page view is `other_page_view`
 * (`type: "other"` + `init`). Do not send `type: "checkout"` unless Insider
 * confirms this partner accepts it. Funnel start stays backend `checkout_started`.
 */
export function insiderCheckoutPage(): void {
  pushPage("other", { name: "Checkout" });
}

/**
 * Web SDK `purchase` is unused. Paid orders go to Insider from the backend
 * API only so the thank-you page does not double-count.
 */
export function insiderPurchasePage(value: InsiderPurchaseValue): void {
  if (process.env.NODE_ENV !== "test") return;
  pushPage("purchase", { ...value });
}

/**
 * Account, login, content, 404, thank-you — Other Page View.
 * PDPs must not call this.
 */
export function insiderOtherPage(name = "Page"): void {
  pushPage("other", { name });
}

/**
 * Call on logout — clears the Insider session link between browser and customer.
 */
export function insiderLogout(): void {
  clearStoredInsiderUser();
  runWhenReady(() => {
    window.Insider?.track?.logout();
  });
}

/**
 * SOW event #2 — product detail page viewed (`product_detail_page_view`).
 * Fire when a PDP mounts and product data is available.
 */
/**
 * Product page for the InOne tester: one `product` row, then exactly one `init`.
 * Writes straight to `InsiderQueue` so a refresh test can see `init` immediately.
 * If the head script already pushed `init`, the product is inserted before it.
 */
/** Page views that already closed with their own init. Basket `cart` is context, not a page. */
const CLOSED_PAGE_TYPES = new Set([
  "home",
  "category",
  "product",
  "other",
  "purchase",
]);

export function ensureInsiderProductPage(product: InsiderProductPayload): void {
  if (typeof window === "undefined" || !envAllows()) return;
  const rows = queue();
  if (rows.some((row) => row.type === "product")) {
    if (!rows.some((row) => row.type === "init")) rows.push({ type: "init" });
    return;
  }
  const entry = { type: "product" as const, value: productQueueValue(product) };
  let lastInit = -1;
  for (let index = 0; index < rows.length; index += 1) {
    if (rows[index]?.type === "init") lastInit = index;
  }
  const before = lastInit > 0 ? rows[lastInit - 1] : undefined;
  const closedPage =
    lastInit >= 0 && CLOSED_PAGE_TYPES.has(String(before?.type ?? ""));
  if (lastInit >= 0 && !closedPage) {
    rows.splice(lastInit, 0, entry);
    return;
  }
  rows.push(entry);
  rows.push({ type: "init" });
}

export function insiderProductViewed(product: InsiderProductPayload): void {
  ensureInsiderProductPage(product);
}

/**
 * SOW event #3 — add to cart (`item_added_to_cart`).
 * Fire AFTER the backend cart API returns success — not on button click.
 * Does not need a following `init` (Insider Web SDK).
 */
export function insiderAddToCart(item: InsiderCartItemPayload): void {
  trackCartItemAdded({
    productId: item.groupcode || item.id,
    variantId: item.id,
    sku: item.sku && item.sku !== item.id ? item.sku : undefined,
    currencyCode: item.currency,
    quantity: item.quantity,
  });
  runWhenReady(() => {
    queue().push({
      type: "add_to_cart",
      value: productQueueValue(item, item.quantity),
    });
  });
}

/**
 * Remove from cart (`item_removed_from_cart`).
 * Fire AFTER the cart DELETE/PATCH success — not on button click.
 * Does not need a following `init`.
 */
export function insiderRemoveFromCart(item: InsiderCartItemPayload): void {
  trackCartItemRemoved({
    productId: item.groupcode || item.id,
    variantId: item.id,
    sku: item.sku && item.sku !== item.id ? item.sku : undefined,
    currencyCode: item.currency,
    quantity: item.quantity,
  });
  runWhenReady(() => {
    queue().push({
      type: "remove_from_cart",
      value: productQueueValue(item, item.quantity),
    });
  });
}

/**
 * Web SDK custom event. `eventName` must exist in Insider Attributes & Events and every parameter
 * type must match its configuration. Fire AFTER ins.js is loaded; never followed by `init`.
 * Returns false when Insider is disabled so callers do not report a delivery that never happened.
 */
export function insiderCustomEvent(
  eventName: string,
  custom: Record<string, string | number | boolean>,
): boolean {
  if (typeof window === "undefined" || !envAllows()) return false;
  runWhenReady(() => {
    queue().push({
      type: "custom_event",
      value: [{ event_name: eventName, event_parameters: { custom } }],
    });
  });
  return true;
}
