import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { NewsletterSection } from "@/features/home/components/NewsletterSection";
import { CatalogEmptyState } from "@/features/catalog/components/CatalogEmptyState";
import type { BlogArticleDetail } from "../data/blogContent";
import { BlogArticleHero } from "./BlogArticleHero";
import { BlogNoteTable } from "./BlogNoteTable";
import { BlogRelatedArticles } from "./BlogRelatedArticles";
import { BlogShareLinks } from "./BlogShareLinks";

/**
 * Figma 915:7094 — Blog Article detail. A server component (UAE-G377): the article is static text,
 * so none of it is sent to the browser as code; only the share links (BlogShareLinks) and the
 * newsletter form run there.
 */
export async function BlogArticlePageView({
  article,
}: {
  article: BlogArticleDetail | null;
}) {
  const { t } = await routeTranslator();

  if (!article) {
    return (
      <CatalogEmptyState
        title={t("blog.notFound.title")}
        description={t("blog.notFound.body")}
      />
    );
  }

  return (
    <div className="bg-page">
      <BlogArticleHero
        image={article.heroImage}
        eyebrow={article.heroEyebrow}
        title={article.heroTitle}
        subtitle={article.heroSubtitle}
      />

      <article className="mx-auto w-full max-w-[720px] px-4 py-10 sm:px-6 sm:py-12 lg:py-14">
        <div className="flex flex-col">
          {article.body.map((block, index) => {
            const key = `${block.type}-${index}`;
            switch (block.type) {
              case "lead":
                return (
                  <p
                    key={key}
                    className="text-title-sm font-medium leading-[1.7] text-sa-primary sm:text-title"
                  >
                    {block.text}
                  </p>
                );
              case "p":
                return (
                  <p
                    key={key}
                    className={`${index === 0 ? "" : "mt-6"} text-body leading-[1.85] text-sa-primary sm:text-title-sm`}
                  >
                    {block.text}
                  </p>
                );
              case "h2":
                return (
                  <h2
                    key={key}
                    className={`${index === 0 ? "" : "mt-11"} font-sans text-title-lg font-bold text-sa-primary sm:text-display-sm`}
                  >
                    {block.text}
                  </h2>
                );
              case "notes":
                return (
                  <div key={key} className="mt-6">
                    <BlogNoteTable rows={block.rows} />
                  </div>
                );
              case "wear":
                return (
                  <div key={key} className="mt-7">
                    <p className="text-caption font-bold uppercase tracking-[0.22em] text-gold-text sm:text-caption">
                      {t("blog.wearItWhen")}
                    </p>
                    <p className="mt-2.5 text-body leading-[1.85] text-sa-primary sm:text-title-sm">
                      {block.text}
                    </p>
                  </div>
                );
              case "quote":
                return (
                  <blockquote
                    key={key}
                    className="mt-10 border-l-[3px] border-terra py-1.5 pl-6 sm:pl-7"
                  >
                    <p className="font-sans text-title-sm font-medium italic leading-[1.45] text-sa-primary sm:text-title-lg">
                      &ldquo;{block.text}&rdquo;
                    </p>
                  </blockquote>
                );
              case "rich":
                return (
                  <div
                    key={key}
                    className={`${index === 0 ? "" : "mt-6"} site-page-body text-body leading-[1.85] text-sa-primary sm:text-title-sm`}
                    dangerouslySetInnerHTML={{ __html: block.html }}
                  />
                );
              default:
                return null;
            }
          })}
        </div>

        <div className="mt-10 border-t border-sa-border pt-5" />

        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {article.tags.map((tag) => (
              <span
                key={tag}
                className="border border-sa-border px-3 py-1 text-caption tracking-[0.04em] text-sa-muted"
              >
                {tag}
              </span>
            ))}
          </div>
          <BlogShareLinks
            sharePath={`/blog/${article.slug}`}
            label={t("blog.share")}
          />
        </div>

        <div className="mt-10">
          <LocaleLink
            href="/blog"
            className="inline-flex text-caption font-bold uppercase tracking-[0.12em] text-terra transition-opacity hover:opacity-80"
          >
            {t("blog.back")}
          </LocaleLink>
        </div>
      </article>

      <BlogRelatedArticles items={article.related} />
      <NewsletterSection />
    </div>
  );
}
