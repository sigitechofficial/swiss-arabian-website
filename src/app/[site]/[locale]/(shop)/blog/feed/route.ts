import { parseSiteKey } from "@/lib/site/siteKey";
import { withSiteHost } from "@/lib/site/siteScope";
import { toLocale } from "@/lib/i18n/locales";
import { resolveCatalogMarketFor } from "@/lib/seo/serverMarket";
import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { withLocalePrefix } from "@/lib/i18n/localePath";
import { getTranslator } from "@/lib/i18n/messages";
import { brandDisplayName } from "@/lib/brand";
import { fetchBlogFeed } from "@/features/blog/api/blogApi";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { requestSiteBase } from "@/lib/seo/requestOrigin";
import { atomFeed } from "@/features/blog/seo/atomFeed";

/** Rebuilt at most every 5 minutes per address and language (a publish refreshes it too, G1132). */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

/**
 * `/blog/feed` (and `/ar/blog/feed` …): the Journal's newest articles in the page's language as
 * an Atom feed (G1130), the counterpart of Shopify's `/blogs/{blog}.atom`. Pages name it in their
 * head, so feed readers find it.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ site: string; locale: string }> }) {
  if (!brandFeatureEnabled("blog")) return new Response("Not found", { status: 404 });
  const { site, locale: rawLocale } = await params;
  const key = parseSiteKey(site);
  if (!key) return new Response("Not found", { status: 404 });
  const locale = toLocale(rawLocale);
  const body = await withSiteHost(
    key.host,
    async () => {
      const { zoneCode, contentLanguage } = await resolveCatalogMarketFor(locale);
      const config = await serverLocaleConfig();
      const t = await getTranslator(locale);
      const base = (await requestSiteBase()) ?? "";
      const posts = await fetchBlogFeed({ zoneCode, languageCode: contentLanguage || locale });
      const brand = brandDisplayName(locale, key.host);
      return atomFeed({
        id: `${base}${withLocalePrefix("/blog", locale, config)}`,
        title: t("blog.feed.title", { brand }),
        language: locale,
        self: `${base}${withLocalePrefix("/blog/feed", locale, config)}`,
        home: `${base}${withLocalePrefix("/blog", locale, config)}`,
        entries: posts.map((p) => ({
          id: `${base}${withLocalePrefix(`/blog/${p.slug}`, locale, config)}`,
          url: `${base}${withLocalePrefix(`/blog/${p.slug}`, locale, config)}`,
          title: p.title,
          summary: p.excerpt,
          published: p.publishedAt,
          author: p.author?.name ?? brand,
          category: p.category,
          image: p.image,
        })),
      });
    },
    key.marketCode,
  );
  return new Response(body, { headers: { "content-type": "application/atom+xml; charset=utf-8" } });
}
