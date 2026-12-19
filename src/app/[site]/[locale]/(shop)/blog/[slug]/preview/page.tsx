import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { fetchBlogArticle } from "@/features/blog/api/blogApi";
import { BlogArticlePageView } from "@brand-ui";
import { requireBrandFeature } from "@/lib/brand/featureGate";

/**
 * An article seen through a signed admin preview link (G1137): drafts and scheduled posts, as the
 * article page will draw them. Never cached (the link is personal and expires), never indexed.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false } };

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ previewId?: string; previewExp?: string; previewToken?: string }>;
};

export default async function BlogArticlePreviewPage({ params, searchParams }: Props) {
  requireBrandFeature("blog");
  const [{ slug }, preview] = await Promise.all([params, searchParams]);
  if (!preview.previewId || !preview.previewExp || !preview.previewToken) notFound();
  const { zoneCode, contentLanguage, locale } = await resolveRequestCatalogMarket();
  const article = await fetchBlogArticle({
    slug,
    zoneCode,
    languageCode: contentLanguage || locale,
    preview: { previewId: preview.previewId, previewExp: preview.previewExp, previewToken: preview.previewToken },
  });
  if (!article) notFound();
  return <BlogArticlePageView article={article} />;
}
