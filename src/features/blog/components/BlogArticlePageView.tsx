import { FileX } from "lucide-react";
import { MediaImage } from "@/components/ui/MediaImage";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { withLocalePrefix } from "@/lib/i18n/localePath";
import { sharedAddressMarketCode } from "@/lib/seo/serverMarket";
import { localizeArticleLinks } from "../utils/articleLinks";
import { languageNameIn } from "@/lib/i18n/locales";
import { CatalogEmptyState } from "@/features/catalog/components/CatalogEmptyState";
import type { BlogArticleDetail } from "../data/blogContent";
import { articleDate } from "../utils/blogDates";
import { responsiveArticleHtml } from "../utils/articleImages";
import { BlogArticleHero } from "./BlogArticleHero";
import { BlogNoteTable } from "./BlogNoteTable";
import { BlogRelatedArticles } from "./BlogRelatedArticles";
import { PdpShare } from "@/features/catalog/components/pdp/PdpShare";
import type { ArticleShare } from "../data/blogContent";

/**
 * Figma 915:7094 — Blog Article detail. A server component (UAE-G377): the article is static text,
 * so none of it is sent to the browser as code; only the share row (PdpShare) and the
 * newsletter form run there. Byline, dates and reading time under the title; the topic and tags link
 * to their lists, and Back always leads to the Journal; the author's card closes the article (G1128, G1135). An article shown in another
 * language than the page's (no translation yet) says so and carries its own language (G1139).
 * Type (owner, 2026-12-31): title 24px (20px on phones), reading text 14px, nothing heavier than medium.
 */
export async function BlogArticlePageView({
  article,
  share,
}: {
  article: BlogArticleDetail | null;
  share?: ArticleShare | null;
}) {
  const { t, locale } = await routeTranslator();
  // Links inside the article follow this page's language and market (G1147).
  const [config, sharedMarket] = await Promise.all([serverLocaleConfig(), sharedAddressMarketCode()]);
  const pagePath = `${sharedMarket ? `/~${sharedMarket}` : ""}${withLocalePrefix(`/blog/${article?.slug ?? ""}`, locale, config)}`;

  if (!article) {
    return <CatalogEmptyState icon={FileX} title={t("blog.notFound.title")} description={t("blog.notFound.body")} />;
  }

  const published = articleDate(article.publishedAt, locale);
  const updated = articleDate(article.updatedAt, locale);
  const lang = article.language;

  return (
    <div className="medium-only bg-page">
      {article.preview ? (
        <p role="status" className="bg-terra px-4 py-2 text-center text-caption font-medium text-white">
          {t("blog.preview.banner")}
        </p>
      ) : null}
      <BlogArticleHero
        image={article.heroImage}
        imageAlt={article.heroImageAlt}
        eyebrow={article.heroEyebrow}
        title={article.heroTitle}
        subtitle={article.heroSubtitle}
        lang={article.fallback ? lang : undefined}
      />

      <article lang={article.fallback ? lang : undefined} className="mx-auto w-full max-w-[720px] px-4 pt-4 pb-10 sm:px-6 sm:pb-12">
        {article.fallback ? (
          <p className="mb-6 border border-sa-border px-4 py-3 text-label text-sa-muted" lang={locale}>
            {t("blog.fallbackNotice", { language: languageNameIn(lang, locale) })}
          </p>
        ) : null}

        <p className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-sa-muted" lang={locale}>
          {article.author ? (
            <LocaleLink href={`/blog/author/${article.author.slug}`} className="font-medium text-sa-primary hover:text-terra">
              {t("blog.byline", { author: article.author.name })}
            </LocaleLink>
          ) : null}
          {published ? (
            <>
              {article.author ? <span aria-hidden>·</span> : null}
              <time dateTime={article.publishedAt ?? undefined}>{t("blog.publishedOn", { date: published })}</time>
            </>
          ) : null}
          <span aria-hidden>·</span>
          <span>{t("blog.readingTime", { count: article.readingMinutes })}</span>
          {updated && updated !== published ? (
            <>
              <span aria-hidden>·</span>
              <time dateTime={article.updatedAt ?? undefined}>{t("blog.updatedOn", { date: updated })}</time>
            </>
          ) : null}
        </p>

        <div className="flex flex-col">
          {article.body.map((block, index) => {
            const key = `${block.type}-${index}`;
            switch (block.type) {
              case "lead":
                return (
                  <p key={key} className="text-body font-medium leading-[1.7] text-sa-primary">
                    {block.text}
                  </p>
                );
              case "p":
                return (
                  <p key={key} className={`${index === 0 ? "" : "mt-4"} text-body-sm leading-[1.75] text-sa-primary`}>
                    {block.text}
                  </p>
                );
              case "h2":
                return (
                  <h2 key={key} className={`${index === 0 ? "" : "mt-8"} font-sans text-title-sm font-medium text-sa-primary`}>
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
                    <p className="text-caption font-medium uppercase tracking-[0.16em] text-gold-text">{t("blog.wearItWhen")}</p>
                    <p className="mt-2.5 text-body-sm leading-[1.75] text-sa-primary">{block.text}</p>
                  </div>
                );
              case "quote":
                return (
                  <blockquote key={key} className="mt-8 border-s-[3px] border-terra py-1.5 ps-6 sm:ps-7">
                    <p className="font-sans text-body-lg font-medium italic leading-[1.45] text-sa-primary">
                      &ldquo;{block.text}&rdquo;
                    </p>
                  </blockquote>
                );
              case "rich":
                return (
                  <div
                    key={key}
                    className={`${index === 0 ? "" : "mt-4"} site-page-body text-body-sm! text-sa-primary [&_h2]:text-title-sm! [&_h3]:text-body-lg! [&_h4]:text-body! [&_img]:h-auto [&_img]:max-w-full`}
                    dangerouslySetInnerHTML={{ __html: responsiveArticleHtml(localizeArticleLinks(block.html, pagePath, config)) }}
                  />
                );
              default:
                return null;
            }
          })}
        </div>

        <div className="mt-8 border-t border-sa-border pt-5" />

        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between" lang={locale}>
          {article.section || article.tags.length ? (
            <div className="flex flex-wrap gap-2">
              {/* Back (below) always leads to the Journal; the article's topic stays one click away here. */}
              {article.section ? (
                <ul className="flex flex-wrap gap-2" aria-label={t("blog.sections.label")}>
                  <li>
                    <LocaleLink href={`/blog/topic/${article.section.handle}`} className="inline-flex border border-sa-border px-3 py-1 text-caption tracking-[0.04em] text-sa-muted transition-colors hover:border-sa-primary hover:text-sa-primary">
                      {article.section.title}
                    </LocaleLink>
                  </li>
                </ul>
              ) : null}
              {article.tags.length ? (
                <ul className="flex flex-wrap gap-2" aria-label={t("blog.tags.label")}>
                  {article.tags.map((tag) => (
                    <li key={tag}>
                      <LocaleLink href={`/blog/tag/${encodeURIComponent(tag)}`} className="inline-flex border border-sa-border px-3 py-1 text-caption tracking-[0.04em] text-sa-muted transition-colors hover:border-sa-primary hover:text-sa-primary">
                        {tag}
                      </LocaleLink>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <span />
          )}
          {share ? (
            // The product page keeps its own heavier "Share" label; here nothing is above medium.
            <div className="[&_#pdp-share-label]:font-medium">
              <PdpShare url={share.url} title={article.heroTitle} image={share.image} />
            </div>
          ) : null}
        </div>

        {article.author && (article.author.bio || article.author.avatar) ? (
          <aside className="mt-10 flex gap-4 border border-sa-border p-5" aria-label={t("blog.author.about")} lang={locale}>
            {article.author.avatar ? (
              <span className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-full bg-sa-surface">
                <MediaImage src={article.author.avatar} alt={article.author.avatarAlt} fill className="object-cover" sizes="56px" />
              </span>
            ) : null}
            <div className="min-w-0">
              <p className="text-caption font-medium uppercase tracking-[0.14em] text-gold-text">{t("blog.author.about")}</p>
              <p className="mt-1 font-medium text-sa-primary">{article.author.name}</p>
              {article.author.role ? <p className="text-label text-sa-muted">{article.author.role}</p> : null}
              {article.author.bio ? <p className="mt-2 text-label leading-[1.7] text-sa-muted">{article.author.bio}</p> : null}
              <LocaleLink href={`/blog/author/${article.author.slug}`} className="mt-3 inline-flex text-caption font-medium uppercase tracking-[0.12em] text-terra hover:opacity-80">
                {t("blog.author.allArticles", { name: article.author.name })}
              </LocaleLink>
            </div>
          </aside>
        ) : null}

        <div className="mt-6" lang={locale}>
          <LocaleLink
            href="/blog"
            className="inline-flex text-caption font-medium uppercase tracking-[0.12em] text-terra transition-opacity hover:opacity-80"
          >
            {t("blog.back")}
          </LocaleLink>
        </div>
      </article>

      <BlogRelatedArticles items={article.related} />
    </div>
  );
}
