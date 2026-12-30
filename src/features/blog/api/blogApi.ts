import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import { apiGet } from "@/lib/api/apiClient";
import { ApiClientError } from "@/lib/api/apiError";
import { fillServerTokens } from "@/features/cms/utils/serverContentTokens";
import type {
  ArticleBlock,
  BlogArticleDetail,
  BlogAuthorInfo,
  BlogJournalText,
  BlogPost,
  BlogSectionInfo,
  BlogSectionLink,
} from "../data/blogContent";

export type BlogListResult = {
  posts: BlogPost[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  /** Sections holding live posts here (the Journal's section links). */
  sections: (BlogSectionLink & { posts: number })[];
};

type Market = { zoneCode: string; languageCode: string };

const EMPTY: BlogListResult = { posts: [], total: 0, page: 1, pageSize: 12, totalPages: 0, sections: [] };

/** Only a real "not here" (404) is null; any other failure throws, so the page keeps its last good copy (G1133). */
async function orNull<T>(read: Promise<T>): Promise<T | null> {
  try {
    return await read;
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
}

/** `{returnWindowDays}` and the others (`contentTokens.ts`) in articles, filled for the market and language. */
const withTokens = <T,>(market: Market, data: T): Promise<T> => fillServerTokens(data, market.languageCode, market.zoneCode);

function params(market: Market, extra: Record<string, string | number | undefined> = {}) {
  const out = new URLSearchParams({ zoneCode: market.zoneCode, languageCode: market.languageCode || "en" });
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== "") out.set(k, String(v));
  return out.toString();
}

/**
 * Live Journal posts for the market + language (no sign-in), narrowed to a section, tag or
 * author. Empty without a market. A failed read throws: the page errors and ISR keeps the last
 * good copy, instead of publishing an empty Journal (UAE-G366).
 */
export async function fetchBlogPosts(
  input: Market & { page?: number; limit?: number; section?: string; tag?: string; author?: string },
): Promise<BlogListResult> {
  if (!input.zoneCode) return EMPTY;
  const data = await apiGet<{
    items: BlogPost[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    sections?: BlogListResult["sections"];
  }>(
    `/storefront/blog/posts?${params(input, {
      page: input.page ?? 1,
      limit: input.limit ?? 12,
      section: input.section,
      tag: input.tag,
      author: input.author,
    })}`,
    { skipAuth: true },
  );
  return {
    posts: await withTokens(input, (data.items ?? []).map(card)),
    total: data.total ?? 0,
    page: data.page ?? 1,
    pageSize: data.pageSize ?? 12,
    totalPages: data.totalPages ?? 0,
    sections: data.sections ?? [],
  };
}

function card(p: Partial<BlogPost> & { slug: string; title: string }): BlogPost {
  return {
    slug: p.slug,
    language: p.language ?? "",
    fallback: Boolean(p.fallback),
    title: p.title,
    excerpt: p.excerpt ?? "",
    category: p.category ?? "",
    section: p.section ?? null,
    author: p.author ?? null,
    image: p.image ?? "",
    imageAlt: p.imageAlt ?? "",
    publishedAt: p.publishedAt ?? null,
    readingMinutes: p.readingMinutes ?? 1,
  };
}

/** The Journal page's own text (admin → Blog → Journal page); null without a market. */
export async function fetchBlogJournal(input: Market): Promise<BlogJournalText | null> {
  if (!input.zoneCode) return null;
  return orNull(apiGet<BlogJournalText>(`/storefront/blog/journal?${params(input)}`, { skipAuth: true }));
}

/** A section with live posts here, or null (its page is then a 404). */
export async function fetchBlogSection(input: Market & { handle: string }): Promise<BlogSectionInfo | null> {
  if (!input.zoneCode || !input.handle) return null;
  return orNull(
    apiGet<BlogSectionInfo>(`/storefront/blog/sections/${encodeURIComponent(input.handle)}?${params(input)}`, {
      skipAuth: true,
    }),
  );
}

/** An author with live posts here, or null (their page is then a 404). */
export async function fetchBlogAuthor(input: Market & { slug: string }): Promise<BlogAuthorInfo | null> {
  if (!input.zoneCode || !input.slug) return null;
  return orNull(
    apiGet<BlogAuthorInfo>(`/storefront/blog/authors/${encodeURIComponent(input.slug)}?${params(input)}`, {
      skipAuth: true,
    }),
  );
}

export type BlogPreviewParams = { previewId?: string; previewExp?: string; previewToken?: string };

/**
 * One live post (or, with a signed admin preview link, a draft), or null when it does not exist
 * for this market + language. A backend failure throws (the cached page stays), never a 404.
 */
export async function fetchBlogArticle(input: Market & { slug: string; preview?: BlogPreviewParams }): Promise<BlogArticleDetail | null> {
  if (!input.zoneCode || !input.slug) return null;
  const data = await orNull(
    apiGet<Omit<BlogArticleDetail, "body"> & { body: ArticleBlock[] }>(
      `/storefront/blog/posts/${encodeURIComponent(input.slug)}?${params(input, { ...input.preview })}`,
      { skipAuth: true },
    ),
  );
  if (!data) return null;
  return withTokens(input, {
    ...data,
    fallback: Boolean(data.fallback),
    preview: Boolean(data.preview),
    heroImageAlt: data.heroImageAlt ?? data.heroTitle,
    section: data.section ?? null,
    author: data.author ?? null,
    body: Array.isArray(data.body) ? cleanArticleBody(data.body) : [],
    tags: data.tags ?? [],
    alternates: data.alternates ?? [],
    related: data.related ?? [],
  });
}

/** Live post addresses in one language for the sitemap, with their other language versions. */
export async function fetchBlogSlugs(input: Market): Promise<{ slug: string; updatedAt: string; alternates: { language: string; slug: string }[] }[]> {
  if (!input.zoneCode) return [];
  // A failed read throws: the sitemap must not drop every article because the backend blinked.
  const rows = await apiGet<{ slug: string; updatedAt: string; alternates?: { language: string; slug: string }[] }[]>(
    `/storefront/blog/slugs?${params(input)}`,
    { skipAuth: true },
  );
  return (Array.isArray(rows) ? rows : []).map((r) => ({ ...r, alternates: r.alternates ?? [] }));
}

/** The newest live posts for the Atom feed. */
export async function fetchBlogFeed(input: Market): Promise<BlogPost[]> {
  if (!input.zoneCode) return [];
  const data = await apiGet<{ items: BlogPost[] }>(`/storefront/blog/feed?${params(input, { limit: 20 })}`, {
    skipAuth: true,
  });
  return withTokens(input, (data.items ?? []).map(card));
}

/** Rich-text blocks are cleaned like website pages (allow-list); an empty result is dropped. */
export function cleanArticleBody(body: ArticleBlock[]): ArticleBlock[] {
  return body.flatMap((block): ArticleBlock[] => {
    if (block.type !== "rich") return [block];
    // Imported articles carry empty paragraphs as spacing: the page's own spacing replaces them.
    const html = sanitizePageHtml(block.html, { demoteH1: true }).replace(
      /<p\b[^>]*>(?:\s|&nbsp;|&#160;|\u00a0|<br\s*\/?>)*<\/p>/gi,
      "",
    );
    return html.trim() ? [{ type: "rich" as const, html }] : [];
  });
}
