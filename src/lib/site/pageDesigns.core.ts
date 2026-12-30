import { buildBrandCode } from "@/lib/brand/publicEnv";
import { resolveBrand } from "@/lib/brand/registry";

/**
 * Page designs (Design 1, Design 2, …). A page can have more than one design in the same build;
 * staff choose which one shoppers see in the admin (Website → Page designs), per brand and per
 * market, and switching back is one click with no deployment.
 *
 * Page keys are the names the admin shows and stores: never renamed once shipped.
 */
export const PAGE_KEYS = [
  "contact",
  "our-story",
  "faq",
  "blog",
  "track",
  "track-courier",
  "policy.exchange-return",
  "policy.shipping",
  "policy.refund",
  "policy.terms",
  "policy.privacy",
  "join-our-team",
  "sales-partner",
  "product-catalogue",
  "home",
  "collection",
  "collections",
  "products",
  "product",
  "side-cart",
  "bag",
  "checkout",
  "account",
] as const;

export type PageKey = (typeof PAGE_KEYS)[number];

/**
 * The designs each brand's build carries beyond Design 1. A page is listed only once its design
 * is built and checked: the admin offers only what is here (the build reports it).
 */
const BRAND_PAGE_DESIGNS: Readonly<Record<string, Partial<Record<PageKey, readonly number[]>>>> = {
  "swiss-arabian": {
    contact: [2],
    "our-story": [2],
    track: [2],
    "policy.exchange-return": [2],
    "policy.refund": [2],
    "policy.shipping": [2],
    "policy.terms": [2],
    "policy.privacy": [2],
    faq: [2],
    blog: [2],
    "track-courier": [2],
    "join-our-team": [2],
    "sales-partner": [2],
    "product-catalogue": [2],
  },
  // Sapil's policy pages in its v2 design (owner 2026-12-24): Design 1 stays the default.
  sapil: {
    // Sapil v2 landing page (owner 2026-12-30): Design 1 (today's home) stays the default.
    home: [2],
    // Sapil v2 collection pages (owner 2026-12-30): The Scent Society exact, the others in its style.
    collection: [2],
    // Sapil v2 shop pages (owner 2026-12-30): the collections list, all products, the product page, the side
    // cart, the bag page and checkout in the v2 design, over the same catalogue, bag and checkout logic.
    collections: [2],
    products: [2],
    product: [2],
    "side-cart": [2],
    bag: [2],
    checkout: [2],
    // Contact us and the account pages in the v2 pattern (owner 2026-12-30).
    contact: [2],
    account: [2],
    "policy.exchange-return": [2],
    "policy.refund": [2],
    "policy.shipping": [2],
    "policy.terms": [2],
    "policy.privacy": [2],
  },
};

/** Every page this build carries, with its designs (Design 1 always): reported to the backend. */
export function buildPageDesigns(themeKey: string = deploymentThemeKey()): Record<string, number[]> {
  const own = BRAND_PAGE_DESIGNS[themeKey] ?? {};
  return Object.fromEntries(
    PAGE_KEYS.map((key) => [key, [...new Set([1, ...(own[key] ?? [])])].sort((a, b) => a - b)]),
  );
}

function deploymentThemeKey(): string {
  return resolveBrand({ brandCode: buildBrandCode() }).themeKey;
}

/** Environments where the team's /preview/design-N pages show a design the market has not switched on. */
export function designPreviewAllowed(env: string): boolean {
  return env === "local" || env === "dev";
}

/**
 * The design to draw: the admin's choice for this address and market when this build carries it,
 * else Design 1 (also when the backend cannot be reached).
 */
export function chooseDesign(
  pageKey: PageKey,
  chosen: Readonly<Record<string, number>>,
  carried: Readonly<Record<string, readonly number[]>> = buildPageDesigns(),
  preview?: number | null,
): number {
  const design = preview || chosen[pageKey];
  return design && (carried[pageKey] ?? []).includes(design) ? design : 1;
}
