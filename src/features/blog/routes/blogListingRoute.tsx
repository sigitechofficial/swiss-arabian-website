import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { D2BlogView } from "@/features/site-pages/design2/D2BlogView";
import { loadD2Page } from "@/features/site-pages/design2/loadD2Page";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { withLocalePrefix } from "@/lib/i18n/localePath";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { fetchBlogAuthor, fetchBlogJournal, fetchBlogPosts, fetchBlogSection } from "@/features/blog/api/blogApi";
import { requireBrandFeature } from "@/lib/brand/featureGate";
import { breadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { BlogPageView, CatalogJsonLd } from "@brand-ui";
import type { BlogListPage, BlogSectionInfo } from "../data/blogContent";
import { blogListJsonLd, articlePath } from "../seo/blogSeo";

/**
 * The Journal and its section, tag and author lists (G1135). Page 1 is the list's address; page N
 * is `?page=N`, served by the proxy from its own cached page (`…/p/N`), so no page reads the
 * request. The market comes from the page tree.
 */
const PAGE_SIZE = 12;

export type BlogListTarget =
  | { kind: "journal" }
  | { kind: "section"; handle: string }
  | { kind: "tag"; tag: string }
  | { kind: "author"; slug: string };

function basePath(target: BlogListTarget): string {
  switch (target.kind) {
    case "journal":
      return "/blog";
    case "section":
      return `/blog/topic/${target.handle}`;
    case "tag":
      return `/blog/tag/${encodeURIComponent(target.tag)}`;
    case "author":
      return `/blog/author/${target.slug}`;
  }
}

type Loaded = { page: BlogListPage; journalSeo: { title: string; description: string }; section: BlogSectionInfo | null };

/** Everything a list page needs, or a 404 for a section, tag or author with nothing live here. */
async function load(target: BlogListTarget, page: number): Promise<Loaded> {
  const { zoneCode, contentLanguage, locale } = await resolveRequestCatalogMarket();
  const market = { zoneCode, languageCode: contentLanguage || locale };
  const { t } = await routeTranslator();
  const [result, journal, section, author] = await Promise.all([
    fetchBlogPosts({
      ...market,
      page,
      limit: PAGE_SIZE,
      section: target.kind === "section" ? target.handle : undefined,
      tag: target.kind === "tag" ? target.tag : undefined,
      author: target.kind === "author" ? target.slug : undefined,
    }),
    fetchBlogJournal(market),
    target.kind === "section" ? fetchBlogSection({ ...market, handle: target.handle }) : Promise.resolve(null),
    target.kind === "author" ? fetchBlogAuthor({ ...market, slug: target.slug }) : Promise.resolve(null),
  ]);
  if (target.kind === "section" && !section) notFound();
  if (target.kind === "author" && !author) notFound();
  // A tag no live post has here is not a page.
  if (target.kind === "tag" && result.total === 0) notFound();
  // Page 2+ past the last page is a 404, not an empty page served as a success (UAE-G366).
  if (page > 1 && page > result.totalPages) notFound();

  // The admin's words for the Journal (Website → Blog → Journal page), else the website's own.
  const journalTitle = journal?.title || t("pages.blog.title");
  const hero = {
    eyebrow: journal?.eyebrow || t("blog.hero.eyebrow"),
    title: journalTitle,
    subtitle: journal?.subtitle || t("pages.blog.description"),
    image: journal?.heroImage || "",
    imageAlt: journal?.heroImageAlt || "",
  };
  const heading =
    target.kind === "section" && section
      ? {
          eyebrow: journalTitle,
          title: section.title,
          subtitle: section.description,
          image: section.heroImage || hero.image,
          imageAlt: section.heroImage ? section.heroImageAlt : hero.imageAlt,
        }
      : target.kind === "tag"
        ? { ...hero, eyebrow: journalTitle, title: t("blog.tag.title", { tag: target.tag }), subtitle: t("blog.tag.description", { tag: target.tag }) }
        : target.kind === "author" && author
          ? { ...hero, eyebrow: journalTitle, title: t("blog.author.title", { name: author.name }), subtitle: author.role }
          : hero;
  const breadcrumbs: BlogListPage["breadcrumbs"] = [
    { label: t("home"), href: "/" },
    ...(target.kind === "journal" ? [{ label: journalTitle }] : [{ label: journalTitle, href: "/blog" }, { label: heading.title }]),
  ];
  return {
    page: {
      kind: target.kind,
      posts: result.posts,
      page,
      totalPages: result.totalPages,
      total: result.total,
      basePath: basePath(target),
      heading,
      headingFromAdmin: Boolean(journal?.title),
      sections: result.sections,
      activeSection: target.kind === "section" ? target.handle : null,
      author,
      breadcrumbs,
    },
    journalSeo: { title: journal?.seoTitle || "", description: journal?.seoDescription || "" },
    section,
  };
}

export async function blogListingMetadata(page: number, target: BlogListTarget = { kind: "journal" }): Promise<Metadata> {
  requireBrandFeature("blog");
  const localeConfig = await serverLocaleConfig();
  const { locale, t } = await routeTranslator();
  const { page: data, journalSeo, section } = await load(target, page);
  const path = data.basePath;
  const title =
    target.kind === "journal"
      ? journalSeo.title || data.heading.title
      : target.kind === "section"
        ? section?.seoTitle || data.heading.title
        : data.heading.title;
  const description =
    target.kind === "journal"
      ? journalSeo.description || data.heading.subtitle
      : target.kind === "section"
        ? section?.seoDescription || section?.description || t("blog.section.description", { section: data.heading.title })
        : data.heading.subtitle;
  const metadata = await pageMetadata({
    path,
    title,
    description,
    image: data.heading.image || null,
    // Each language has its own posts and page count: page 2+ names no other language (UAE-G366);
    // a tag exists in the languages that use it only.
    singleLanguage: page > 1 || target.kind === "tag",
  });
  if (page > 1) {
    // Page 2+ is its own page for search engines (self-canonical), not a copy of page 1.
    metadata.alternates = { canonical: `${withLocalePrefix(path, locale, localeConfig)}?page=${page}` };
  }
  // Feed readers find the Journal's Atom feed from any of its pages.
  metadata.alternates = {
    ...metadata.alternates,
    types: { "application/atom+xml": withLocalePrefix("/blog/feed", locale, localeConfig) },
  };
  // A list with a single post is thin: followed, not indexed. The Journal waits for a live post.
  const thin = target.kind === "journal" ? data.total === 0 : data.total < 2;
  return thin ? { ...metadata, robots: { index: false, follow: true } } : metadata;
}

/** Breadcrumbs and the Blog with its posts, for search engines (SEO audit p16). */
async function listJsonLd(data: BlogListPage) {
  const localeConfig = await serverLocaleConfig();
  const { locale } = await routeTranslator();
  const url = (path: string) => withLocalePrefix(path, locale, localeConfig);
  const crumbs = breadcrumbJsonLd(data.breadcrumbs.map((c) => ({ name: c.label, url: url(c.href ?? data.basePath) })));
  const blog = blogListJsonLd({
    name: data.heading.title,
    description: data.heading.subtitle,
    url: url(data.basePath),
    posts: data.posts,
    postUrl: (post) => articlePath(post.slug, post.language, localeConfig) ?? url(`/blog/${post.slug}`),
  });
  return [crumbs, blog] as const;
}

/** Home › Journal › Section › Article, for search engines (SEO audit p16: breadcrumbs on every page). */
export async function blogBreadcrumbs(article?: { title: string; slug: string; section?: { handle: string; title: string } | null }) {
  const localeConfig = await serverLocaleConfig();
  const { locale, t } = await routeTranslator();
  const items = [
    { name: t("home"), url: withLocalePrefix("/", locale, localeConfig) },
    { name: t("pages.blog.title"), url: withLocalePrefix("/blog", locale, localeConfig) },
  ];
  if (article?.section)
    items.push({ name: article.section.title, url: withLocalePrefix(`/blog/topic/${article.section.handle}`, locale, localeConfig) });
  if (article) items.push({ name: article.title, url: withLocalePrefix(`/blog/${article.slug}`, locale, localeConfig) });
  return breadcrumbJsonLd(items);
}

export async function BlogListing({ page, target = { kind: "journal" } }: { page: number; target?: BlogListTarget }) {
  requireBrandFeature("blog");
  const { page: data } = await load(target, page);
  const [crumbs, blog] = await listJsonLd(data);
  // Website → Page designs: the Journal in Design 2 when chosen (its words stay the Journal page's).
  const { zoneCode, locale } = await resolveRequestCatalogMarket();
  const design2 = await loadD2Page("blog", locale, zoneCode, false);
  const { t } = await routeTranslator();
  return (
    <>
      <CatalogJsonLd data={crumbs} />
      <CatalogJsonLd data={blog} />
      {design2 ? <D2BlogView data={data} t={t} locale={locale} sections={design2} /> : <BlogPageView {...data} />}
    </>
  );
}
