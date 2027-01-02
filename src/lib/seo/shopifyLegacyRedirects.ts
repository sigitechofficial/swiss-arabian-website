import {
  localePrefixOf,
  stripLocalePrefix,
  internalLocalePath,
} from "@/lib/i18n/localePath";
import { getBrandConfig } from "@/lib/brand";
import type { PolicyType } from "@/features/site-pages/api/sitePages.service";

/**
 * Permanent (301) redirects for Shopify's standard URL shapes, so links and
 * search results from the old store land on the platform's own pages.
 *
 * Product and collection handles themselves are resolved by the catalog
 * (slug, per-market handle, alias) — this only rewrites the URL *shape*.
 * Addresses in another language keep their prefix ("/ar").
 */

const ACCOUNT_REDIRECTS: Array<[RegExp, string]> = [
  [/^\/account\/login\/?$/, "/login"],
  [/^\/account\/register\/?$/, "/register"],
  [/^\/account\/(recover|reset)(\/.*)?$/, "/forgot-password"],
  [/^\/account\/activate(\/.*)?$/, "/login"],
  // Shopify order tokens only — platform order ids (UUIDs) are real detail pages.
  [
    /^\/account\/orders\/(?![0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$)[^/]+\/?$/i,
    "/account/orders",
  ],
  [/^\/account\/logout\/?$/, "/"],
];

/** Addresses only Shopify has, from Google and from the emails its stores sent (UAE-G1652). */
const SHOPIFY_ONLY_ADDRESSES: Array<[RegExp, string]> = [
  [/^\/collections\/(?:vendors|types)\/?$/, "/products"],
  // "You left something in your bag": the old bag is gone, the shopper's own bag opens.
  [/^\/(?:\d+\/)?checkouts\/.+$/, "/cart"],
  [/^\/cart\/c\/.+$/, "/cart"],
  // An order's page of the old store.
  [/^\/\d+\/orders\/.+$/, "/track"],
  // An old gift card's page: its code does not work here, staff give a new one.
  [/^\/gift_cards\/.+$/, "/contact"],
];

/** Shopify default page handles with a platform page of the same purpose. */
const PAGE_REDIRECTS: Record<string, string> = {
  "about-us": "/our-story",
  about: "/our-story",
  "our-story": "/our-story",
  // UAE store handle for "About Us" (footer link).
  "our-story-1": "/our-story",
  faq: "/faq",
  faqs: "/faq",
  "store-locator": "/store-locator",
  stores: "/store-locator",
  "our-stores": "/store-locator",
  "track-order": "/track",
  "track-your-order": "/track",
  // Gift sets differ per market (giftsets-gifts, gifting-collection …).
  "gift-box": "/collections",
  subscription: "/subscriptions",
  subscriptions: "/subscriptions",
  // Shopify app and utility pages (completeness report, 11 Nov 2026): same purpose here.
  wishlist: "/account/wishlist",
  "swym-share-wishlist": "/account/wishlist",
  "rapid-search-results": "/search",
  "search-results": "/search",
  "search-results-v-next": "/search",
  "order-status": "/track",
  locator: "/store-locator",
  "virtual-tour": "/store-locator",
  blogs: "/blog",
  "joy-subscription": "/subscriptions",
  "manage-subscriptions": "/subscriptions",
  "return-form": "/account/returns",
  "subscribe-form": "/",
  shortcode: "/",
  shortcoe: "/",
  "scent-finder": "/collections",
  "bundles-1": "/collections/bundles",
  "collection-bundle": "/collections/bundles",
  // Both markets have the catalogue download page.
  "product-catalogue": "/pages/download-product-catalogue",
  "product-catalog": "/pages/download-product-catalogue",
  "product-feed": "/pages/download-product-catalogue",
  "h1-class-remove-head-product-catalogue-h1": "/pages/download-product-catalogue",
};

/**
 * Old links with a market folder (e.g. "/uae/return-policy/" in imported FAQ text).
 * The market is chosen by the shopper here, so the folder is dropped.
 */
const MARKET_FOLDERS = ["uae", "ae", "ksa", "sa", "qatar", "qa"];

/**
 * Shopify's built-in policies (/policies/…) are a second, English-only copy with
 * different text. The market's own policy page of the same kind is the real one
 * (English + Arabic). Which page that is, is the market's choice (one published
 * page per kind, UAE-G457), so these name the KIND only; the proxy sends the
 * address to the market's page (`policyAddressRedirect`), or lets it 404 when the
 * market publishes none.
 */
const POLICY_KINDS: Record<string, PolicyType> = {
  "shipping-policy": "SHIPPING",
  "refund-policy": "REFUND",
  "privacy-policy": "PRIVACY",
  "terms-of-service": "TERMS",
  "contact-information": "CONTACT",
};

/** Short Shopify paths (no "/pages/") seen in imported content and links. */
const SHORT_PAGE_REDIRECTS: Record<string, string> = {
  "track-order": "/track",
  "track-your-order": "/track",
};

/** Short Shopify policy paths: the market's page of that kind, like `/policies/…`. */
const SHORT_POLICY_KINDS: Record<string, PolicyType> = {
  "return-policy": "REFUND",
  returns: "REFUND",
  "refund-policy": "REFUND",
  "privacy-policy": "PRIVACY",
  "shipping-policy": "SHIPPING",
  "terms-and-conditions": "TERMS",
};

/**
 * One store's own Shopify addresses (its page renames, short links, market folders).
 * Shopify's standard URL shapes below apply to every brand that came from Shopify.
 */
type StoreRedirects = {
  pages: Record<string, string>;
  policies: Record<string, PolicyType>;
  shortPages: Record<string, string>;
  shortPolicies: Record<string, PolicyType>;
  marketFolders: readonly string[];
};

const NO_STORE_REDIRECTS: StoreRedirects = {
  pages: {},
  policies: {},
  shortPages: {},
  shortPolicies: {},
  marketFolders: [],
};

/** Store-specific tables per brand. A brand not listed only gets the standard shapes. */
const STORE_REDIRECTS: Record<string, StoreRedirects> = {
  SWISS_ARABIAN: {
    pages: PAGE_REDIRECTS,
    policies: POLICY_KINDS,
    shortPages: SHORT_PAGE_REDIRECTS,
    shortPolicies: SHORT_POLICY_KINDS,
    marketFolders: MARKET_FOLDERS,
  },
};

function storeRedirectsFor(brandCode: string): StoreRedirects {
  return STORE_REDIRECTS[brandCode.toUpperCase()] ?? NO_STORE_REDIRECTS;
}

/** Where an old address goes: a fixed path, the market's policy page of a kind, or nowhere. */
type LegacyTarget = { path: string } | { policy: PolicyType } | null;

function rewriteBare(path: string, store: StoreRedirects): LegacyTarget {
  // The store locator itself lives at /store-locator (SEO audit p22–23); the
  // Shopify page /pages/store-locator redirects there (PAGE_REDIRECTS).
  const folder = /^\/([^/]+)(\/.*)?$/.exec(path);
  if (folder && store.marketFolders.includes(folder[1].toLowerCase())) {
    const rest = folder[2] && folder[2] !== "/" ? folder[2] : "/";
    return rewriteBare(rest, store) ?? { path: rest.replace(/(.)\/$/, "$1") };
  }
  const short = /^\/([^/]+)\/?$/.exec(path);
  if (short) {
    const handle = short[1].toLowerCase();
    if (store.shortPages[handle]) return { path: store.shortPages[handle] };
    if (store.shortPolicies[handle]) return { policy: store.shortPolicies[handle] };
  }

  // Shopify's built-in "all products" collection.
  if (/^\/collections\/all\/?$/.test(path)) return { path: "/products" };

  // /collections/{collection}/products/{product} → canonical product URL.
  const nested = /^\/collections\/[^/]+\/products\/([^/]+)\/?$/.exec(path);
  if (nested) return { path: `/products/${nested[1]}` };

  for (const [pattern, target] of SHOPIFY_ONLY_ADDRESSES) {
    if (pattern.test(path)) return { path: target };
  }
  // A collection narrowed by a tag (/collections/{collection}/{tag}) → the collection.
  const narrowed = /^\/collections\/([^/]+)\/[^/]+\/?$/.exec(path);
  if (narrowed) return { path: `/collections/${narrowed[1]}` };

  for (const [pattern, target] of ACCOUNT_REDIRECTS) {
    if (pattern.test(path)) return { path: target };
  }

  const policy = /^\/policies\/([^/]+)\/?$/.exec(path);
  if (policy) {
    const kind = store.policies[policy[1].toLowerCase()];
    return kind ? { policy: kind } : null;
  }

  const page = /^\/pages\/([^/]+)\/?$/.exec(path);
  if (page) {
    const target = store.pages[page[1].toLowerCase()];
    return target ? { path: target } : null;
  }

  // /blogs/{blog}/tagged/{tag} → /blog/tag/{tag} (Shopify's tag lists, G1135).
  const tagged = /^\/blogs\/[^/]+\/tagged\/([^/]+)\/?$/.exec(path);
  if (tagged) return { path: `/blog/tag/${tagged[1]}` };

  // /blogs/{blog}/{article} → /blog/{article}; /blogs/{blog} → /blog (the Journal: a blog's
  // section may have nothing live in this market, and the Journal always answers).
  const article = /^\/blogs\/[^/]+\/([^/]+)\/?$/.exec(path);
  if (article) return { path: `/blog/${article[1]}` };
  if (/^\/blogs\/[^/]+\/?$/.test(path)) return { path: "/blog" };
  // A bare /blogs (typed, or an old link) is the Journal too.
  if (/^\/blogs\/?$/.test(path)) return { path: "/blog" };

  return null;
}

/** The brand's old addresses as lists, for the report to the backend (601): it must not call them dead links. */
export function shopifyLegacyAddresses(brandCode: string): {
  old: Record<string, string>;
  oldPolicies: Record<string, string>;
  marketFolders: string[];
} {
  const store = storeRedirectsFor(brandCode);
  // The account addresses are patterns: asked as an address would be, so this list cannot differ from what the site does.
  const account = ["login", "register", "recover", "reset", "activate", "logout"].flatMap((name) => {
    const target = shopifyLegacyRedirect(`/account/${name}`, brandCode);
    return target ? [[`/account/${name}`, target] as const] : [];
  });
  const under = <T extends string>(prefix: string, table: Record<string, T>) =>
    Object.entries(table).map(([handle, target]) => [`${prefix}${handle}`, target] as const);
  return {
    old: Object.fromEntries([...account, ...under("/pages/", store.pages), ...under("/", store.shortPages)]),
    oldPolicies: Object.fromEntries([...under("/policies/", store.policies), ...under("/", store.shortPolicies)]),
    marketFolders: [...store.marketFolders],
  };
}

function legacyTargetOf(pathname: string, brandCode: string): { prefix: string | null; bare: string; target: LegacyTarget } {
  const prefix = localePrefixOf(pathname);
  const bare = prefix ? stripLocalePrefix(pathname) : pathname;
  return { prefix, bare, target: rewriteBare(bare, storeRedirectsFor(brandCode)) };
}

/**
 * Target path for an old Shopify URL, or null when no fixed redirect applies. Old policy
 * addresses are not answered here: their target is the market's own page (see
 * `shopifyLegacyPolicy`).
 */
export function shopifyLegacyRedirect(
  pathname: string,
  brandCode: string = getBrandConfig().code,
): string | null {
  const { prefix, bare, target } = legacyTargetOf(pathname, brandCode);
  if (!target || !("path" in target) || target.path === bare) return null;
  if (!prefix) return target.path;
  return internalLocalePath(target.path, prefix);
}

/**
 * The policy kind an old Shopify policy address stands for (`/policies/privacy-policy`,
 * `/return-policy`, `/uae/return-policy` …), or null when it is not one (UAE-G457).
 */
export function shopifyLegacyPolicy(
  pathname: string,
  brandCode: string = getBrandConfig().code,
): PolicyType | null {
  const { target } = legacyTargetOf(pathname, brandCode);
  return target && "policy" in target ? target.policy : null;
}
