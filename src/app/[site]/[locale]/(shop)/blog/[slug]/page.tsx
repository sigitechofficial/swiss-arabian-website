import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { fetchBlogArticle } from "@/features/blog/api/blogApi";
import { BlogArticlePageView, CatalogJsonLd } from "@brand-ui";
import { blogBreadcrumbs } from "@/features/blog/routes/blogListingRoute";
import { blogArticleMetadata, blogPostingJsonLd, articlePath } from "@/features/blog/seo/blogSeo";
import { requireBrandFeature } from "@/lib/brand/featureGate";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { withLocalePrefix } from "@/lib/i18n/localePath";
import { absoluteUrl, requestOrigin, requestSiteBase } from "@/lib/seo/requestOrigin";

/** A Journal article. Kept 5 minutes; a publish, edit or unpublish refreshes it at once (G1132). */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

async function load(slug: string) {
  const { zoneCode, contentLanguage, locale } = await resolveRequestCatalogMarket();
  return fetchBlogArticle({ slug, zoneCode, languageCode: contentLanguage || locale });
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  requireBrandFeature("blog");
  const { slug } = await params;
  const article = await load(slug);
  if (!article) {
    const { t } = await routeTranslator();
    return { title: t("blog.notFound.title"), robots: { index: false, follow: true } };
  }
  return blogArticleMetadata(article);
}

export default async function BlogArticlePage({ params }: Props) {
  requireBrandFeature("blog");
  const { slug } = await params;
  const article = await load(slug);
  if (!article) notFound();
  const { zoneCode } = await resolveRequestCatalogMarket();
  const { locale } = await routeTranslator();
  const config = await serverLocaleConfig();
  const url = articlePath(article.slug, article.language, config) ?? withLocalePrefix(`/blog/${article.slug}`, locale, config);
  // The same share row as a product page (icons, copy link, the phone's share sheet): the
  // article's canonical address and its cover.
  const [origin, base] = await Promise.all([requestOrigin(), requestSiteBase()]);
  const share = {
    url: absoluteUrl(base, url),
    image: article.heroImage ? absoluteUrl(origin, article.heroImage) : null,
  };
  return (
    <>
      <CatalogJsonLd data={await blogBreadcrumbs({ title: article.heroTitle, slug: article.slug, section: article.section })} />
      <CatalogJsonLd
        data={await blogPostingJsonLd(article, {
          locale,
          zoneCode,
          url,
          authorUrl: article.author ? withLocalePrefix(`/blog/author/${article.author.slug}`, locale, config) : null,
        })}
      />
      <BlogArticlePageView article={article} share={share} />
    </>
  );
}
