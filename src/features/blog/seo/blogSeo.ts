import { blogArticleHreflang, marketSites } from "@/lib/seo/marketAlternates";
import { loadServerMarkets, pageOwnMarketCode } from "@/lib/seo/serverMarket";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { withLocalePrefix } from "@/lib/i18n/localePath";
import { baseLanguage } from "@/lib/i18n/locales";
import { loadBrandIdentityFor } from "@/lib/seo/brandIdentity";
import { ORGANIZATION_ID, WEBSITE_ID, plainSchemaText } from "@/features/catalog/components/CatalogJsonLd";
import type { BlogArticleDetail, BlogPost } from "../data/blogContent";

type LocaleConfig = Awaited<ReturnType<typeof serverLocaleConfig>>;

/** The website locale that serves a content language ("ar" → "ar"), or null when none does. */
export function localeForLanguage(language: string, config: LocaleConfig): string | null {
  return config.locales.find((code) => baseLanguage(code) === baseLanguage(language)) ?? null;
}

/** An article's address in its own language. */
export function articlePath(slug: string, language: string, config: LocaleConfig): string | null {
  const locale = localeForLanguage(language, config);
  return locale ? withLocalePrefix(`/blog/${slug}`, locale, config) : null;
}

/**
 * Metadata of an article (G1127, G1130): hreflang only to the versions that exist (x-default:
 * the main language's), the canonical at the original when the visitor's language has no
 * version (G1139), og:type article with its dates, author, section and tags, the cover as the
 * share picture. A preview is never indexed.
 */
export async function blogArticleMetadata(article: BlogArticleDetail): Promise<Metadata> {
  const config = await serverLocaleConfig();
  const metadata = await pageMetadata({
    path: `/blog/${article.slug}`,
    title: article.seoTitle || article.heroTitle,
    description: article.seoDescription || article.heroSubtitle,
    singleLanguage: true,
    image: article.heroImage || null,
  });
  const languages: Record<string, string> = {};
  for (const v of article.alternates) {
    const path = articlePath(v.slug, v.language, config);
    const locale = localeForLanguage(v.language, config);
    if (path && locale) languages[locale] = path;
  }
  const defaultVersion = languages[config.defaultLocale] ?? Object.values(languages)[0];
  // Published in several markets: hreflang names each market's address (en-AE, en-SA, …),
  // in the languages the article is written in there (G1149). A fallback page is not named.
  const acrossMarkets = article.fallback ? null : await articleMarketHreflang(article);
  const original = articlePath(article.slug, article.language, config);
  const feedLocale = localeForLanguage(article.language, config) ?? config.defaultLocale;
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: { "application/atom+xml": withLocalePrefix("/blog/feed", feedLocale, config) },
      ...(article.fallback && original ? { canonical: original } : {}),
      ...(acrossMarkets
        ? { languages: acrossMarkets }
        : Object.keys(languages).length > 1
          ? { languages: { ...languages, ...(defaultVersion ? { "x-default": defaultVersion } : {}) } }
          : {}),
    },
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      ...(article.publishedAt ? { publishedTime: article.publishedAt } : {}),
      ...(article.updatedAt ? { modifiedTime: article.updatedAt } : {}),
      ...(article.author ? { authors: [article.author.name] } : {}),
      ...(article.section ? { section: article.section.title } : {}),
      ...(article.tags.length ? { tags: article.tags } : {}),
    },
    ...(article.preview ? { robots: { index: false, follow: false } } : {}),
  };
}

/** hreflang across the brand's market websites for an article, or null (one market only). */
async function articleMarketHreflang(article: BlogArticleDetail): Promise<Record<string, string> | null> {
  const [list, ownZoneCode] = await Promise.all([loadServerMarkets(), pageOwnMarketCode()]);
  if (!ownZoneCode) return null;
  return blogArticleHreflang({
    slug: article.slug,
    ownZoneCode,
    defaultZoneCode: list?.brandDefaultMarketCode ?? null,
    sites: marketSites(list),
    ownLanguages: article.alternates.map((a) => a.language),
  });
}

/** Structured data of an article: BlogPosting with its author and the brand as publisher. */
export async function blogPostingJsonLd(
  article: BlogArticleDetail,
  input: { locale: string; zoneCode: string; url: string; authorUrl?: string | null; sectionUrl?: string | null },
): Promise<Record<string, unknown>> {
  const brand = await loadBrandIdentityFor(input.locale, input.zoneCode);
  const logo = brand.squareLogo || brand.logo;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${input.url}#article`,
    mainEntityOfPage: { "@type": "WebPage", "@id": input.url },
    url: input.url,
    headline: plainSchemaText(article.heroTitle)?.slice(0, 110),
    description: plainSchemaText(article.seoDescription || article.heroSubtitle),
    inLanguage: article.language,
    ...(article.heroImage ? { image: [article.heroImage] } : {}),
    ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
    ...(article.updatedAt ? { dateModified: article.updatedAt } : {}),
    ...(article.section ? { articleSection: article.section.title } : {}),
    ...(article.tags.length ? { keywords: article.tags.join(", ") } : {}),
    wordCount: undefined,
    ...(article.author
      ? {
          author: {
            "@type": "Person",
            name: article.author.name,
            ...(input.authorUrl ? { url: input.authorUrl } : {}),
            ...(article.author.avatar ? { image: article.author.avatar } : {}),
            ...(article.author.links.length ? { sameAs: article.author.links } : {}),
            ...(article.author.role ? { jobTitle: article.author.role } : {}),
          },
        }
      : { author: { "@type": "Organization", "@id": ORGANIZATION_ID, name: brand.name } }),
    publisher: {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: brand.name,
      ...(logo ? { logo: { "@type": "ImageObject", url: logo } } : {}),
    },
    isPartOf: { "@type": "Blog", "@id": "/blog#blog" },
  };
}

/** Structured data of a list (Journal, section, tag, author): the Blog and its posts. */
export function blogListJsonLd(input: { name: string; description?: string; url: string; posts: BlogPost[]; postUrl: (post: BlogPost) => string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": "/blog#blog",
    name: plainSchemaText(input.name),
    ...(input.description ? { description: plainSchemaText(input.description) } : {}),
    url: input.url,
    isPartOf: { "@type": "WebSite", "@id": WEBSITE_ID },
    publisher: { "@id": ORGANIZATION_ID },
    blogPost: input.posts.map((post) => ({
      "@type": "BlogPosting",
      headline: plainSchemaText(post.title)?.slice(0, 110),
      url: input.postUrl(post),
      ...(post.image ? { image: post.image } : {}),
      ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
      inLanguage: post.language,
      ...(post.author ? { author: { "@type": "Person", name: post.author.name } } : {}),
    })),
  };
}
