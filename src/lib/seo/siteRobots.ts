import { seoIndexingEnabled } from "@/lib/config/runtime";
import { LOCALES } from "@/lib/i18n/locales";
import { requestOrigin } from "@/lib/seo/requestOrigin";
import { loadServerMarkets } from "@/lib/seo/serverMarket";
import { marketSites } from "@/lib/seo/marketAlternates";

/** Private or endless pages (like Shopify's robots.txt): never in search results. */
const PRIVATE_PATHS = [
  "/cart",
  "/checkout",
  "/account",
  "/order-confirmation",
  "/payments",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify",
  "/search",
  "/track",
  "/preview",
  "/api",
  "/*?*sort=",
  "/*?*q=",
];

/**
 * Pictures Google must read although a rule above covers their address: every resized product photo
 * (`/_next/image?...&q=75`, caught by the search rule) and the picture of a shared link (under `/api`).
 * The longer rule counts, so these win.
 */
const PICTURE_PATHS = ["/_next/image", "/api/share-image"];

/**
 * robots.txt of the website being served (run inside `withSiteHost`). Nothing
 * is crawled until indexing is switched on for the production site
 * (seoIndexingEnabled(): production with SEO_INDEXING_ENABLED=true). A market website names its own
 * sitemap; a root domain without a market of its own (it redirects to its markets'
 * addresses) names its markets' sitemaps: the market websites', and those of the
 * markets it serves itself (`/~KWT/sitemap.xml`). Private pages are closed under
 * those markets' segments too.
 */
export async function siteRobotsTxt(): Promise<string> {
  if (!seoIndexingEnabled()) {
    return ["User-agent: *", "Disallow: /", ""].join("\n");
  }
  const origin = await requestOrigin();
  const list = await loadServerMarkets();
  const sites = marketSites(list ?? null);
  // Markets this address serves at `/~CODE` (also when it is a market's own website).
  const servedHere = sites.filter((site) => site.basePath && site.origin === origin);
  const sitemaps =
    list && !list.siteMarketCode && sites.length > 0
      ? sites.map((site) => `${site.origin}${site.basePath}/sitemap.xml`)
      : origin
        ? [
            `${origin}/sitemap.xml`,
            ...servedHere.map((site) => `${site.origin}${site.basePath}/sitemap.xml`),
          ]
        : [];
  const disallow = PRIVATE_PATHS.flatMap((path) => [
    path,
    // Every language prefix the website knows (any market's default may differ).
    ...LOCALES.map((code) => `/${code}${path}`),
    // The same under a market's segment on the shared address (`/~KWT/ar/cart`).
    `/~*${path}`,
    ...LOCALES.map((code) => `/~*/${code}${path}`),
  ]);
  return [
    "User-agent: *",
    "Allow: /",
    ...PICTURE_PATHS.map((path) => `Allow: ${path}`),
    ...disallow.map((path) => `Disallow: ${path}`),
    "",
    ...(origin ? [`Host: ${origin}`] : []),
    ...sitemaps.map((url) => `Sitemap: ${url}`),
    "",
  ].join("\n");
}
