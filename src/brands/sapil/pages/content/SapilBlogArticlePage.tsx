"use client";

import { useSyncExternalStore } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { localeDisplayName } from "@/lib/i18n/locales";
import type { BlogArticleDetail } from "@/features/blog/data/blogContent";
import { articleDate } from "@/features/blog/utils/blogDates";
import { responsiveArticleHtml } from "@/features/blog/utils/articleImages";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Breadcrumbs, Button, EYEBROW, SectionHead, Wrap, cx } from "../../ui";
import { SapilBlogPostCard } from "../../components/content/BlogPostCard";
import { SAPIL_PROSE } from "../../components/content/prose";
import { SapilLink } from "../../components/shared/SapilLink";
import { SapilStatePanel } from "../../components/states/SapilStatePanel";

const noSubscribe = () => () => {};

/**
 * Sapil's `BlogArticlePageView` (system design): header with byline, date and reading time, picture,
 * article typography, topics (links), share, the author's card, related posts. An article shown in
 * another language than the page's says so and carries its own language (G1139).
 */
export function SapilBlogArticlePage({ article }: { article: BlogArticleDetail | null }) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const sharePath = article ? `/blog/${article.slug}` : "/blog";
  // Full address in the browser; the path while rendering on the server (no mismatch).
  const shareUrl = useSyncExternalStore(noSubscribe, () => window.location.href.split("?")[0], () => sharePath);

  if (!article) {
    return (
      <SapilStatePanel
        eyebrow={t("content.blog")}
        title={t("content.articleMissingTitle")}
        accent={t("content.articleMissingAccent")}
        lead={t("content.articleMissingLead")}
        actions={
          <Button href="/blog" LinkComponent={SapilLink}>
            {t("content.backToBlog")}
          </Button>
        }
      />
    );
  }

  const title = article.heroTitle;
  const share = [
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}` },
    { label: "X", href: `https://x.com/intent/post?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}` },
    { label: "Pinterest", href: `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(shareUrl)}&description=${encodeURIComponent(title)}` },
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${title} ${shareUrl}`)}` },
  ];
  const published = articleDate(article.publishedAt, locale);
  const updated = articleDate(article.updatedAt, locale);
  const lang = article.fallback ? article.language : undefined;

  return (
    <div className="pb-[88px]">
      {article.preview ? (
        <p role="status" className="bg-sapil-accent px-[16px] py-[10px] text-center text-[14px] font-[600] text-sapil-white">
          {t("content.previewBanner")}
        </p>
      ) : null}
      <Wrap>
        <Breadcrumbs
          label={t("content.breadcrumb")}
          items={[
            { label: t("content.home"), href: "/" },
            { label: t("content.blog"), href: "/blog" },
            ...(article.section ? [{ label: article.section.title, href: `/blog/topic/${article.section.handle}` }] : []),
            { label: title },
          ]}
          LinkComponent={SapilLink}
        />
      </Wrap>
      <article lang={lang}>
        <header className="max-w-[820px] mx-auto px-sapil-gut text-center mt-[24px] mb-[32px]">
          {article.heroEyebrow ? <p className={EYEBROW}>{article.heroEyebrow}</p> : null}
          <h1 className="font-sapil-display !font-[400] text-[clamp(36px,5vw,72px)] !leading-[1.04] mt-[14px] mb-[12px]">{title}</h1>
          {article.heroSubtitle ? <p className="font-sapil-serif italic text-[20px] text-sapil-ink-2">{article.heroSubtitle}</p> : null}
          <p className="mt-[16px] flex flex-wrap items-center justify-center gap-x-[8px] gap-y-[4px] text-[14px] text-sapil-muted" lang={locale}>
            {article.author ? (
              <SapilLink href={`/blog/author/${article.author.slug}`} className="font-[600] text-sapil-ink hover:text-sapil-accent">
                {t("content.byline", { author: article.author.name })}
              </SapilLink>
            ) : null}
            {published ? (
              <>
                {article.author ? <span aria-hidden>·</span> : null}
                <time dateTime={article.publishedAt ?? undefined}>{t("content.publishedOn", { date: published })}</time>
              </>
            ) : null}
            <span aria-hidden>·</span>
            <span>{t("content.readingTime", { count: article.readingMinutes })}</span>
            {updated && updated !== published ? (
              <>
                <span aria-hidden>·</span>
                <time dateTime={article.updatedAt ?? undefined}>{t("content.updatedOn", { date: updated })}</time>
              </>
            ) : null}
          </p>
        </header>
        {article.heroImage ? (
          <Wrap>
            <div className="relative aspect-[16/7] rounded-[32px] overflow-hidden bg-sapil-sand max-900:aspect-[4/3] max-900:rounded-[24px]">
              <MediaImage src={article.heroImage} alt={article.heroImageAlt} fill preload sizes="(max-width: 1440px) 100vw, 1440px" className="object-cover" />
            </div>
          </Wrap>
        ) : null}
        <div className={cx("max-w-[720px] mx-auto px-sapil-gut mt-[48px]", SAPIL_PROSE)}>
          {article.fallback ? (
            <p className="rounded-sapil border border-sapil-line-2 bg-sapil-card px-[16px] py-[12px] !text-[14px] text-sapil-ink-2" lang={locale}>
              {t("content.fallbackNotice", { language: localeDisplayName(article.language) })}
            </p>
          ) : null}
          {article.body.map((block, index) => {
            const key = `${block.type}-${index}`;
            switch (block.type) {
              case "lead":
                return (
                  <p key={key} className="!text-[20px] !leading-[1.6] text-sapil-ink">
                    {block.text}
                  </p>
                );
              case "p":
                return <p key={key}>{block.text}</p>;
              case "h2":
                return <h2 key={key}>{block.text}</h2>;
              case "notes":
                return (
                  <dl key={key} className="border-t border-sapil-line">
                    {block.rows.map((row) => (
                      <div key={row.label} className="grid grid-cols-[110px_minmax(0,1fr)] gap-[12px] py-[12px] border-b border-sapil-line text-[15px]">
                        <dt className={cx(EYEBROW, "pt-[3px]")}>{row.label}</dt>
                        <dd className="text-sapil-ink">{row.notes}</dd>
                      </div>
                    ))}
                  </dl>
                );
              case "wear":
                return (
                  <div key={key} className="rounded-sapil bg-sapil-p-mint p-[20px]">
                    <p className={EYEBROW}>{t("content.wearItWhen")}</p>
                    <p className="mt-[8px] text-sapil-ink">{block.text}</p>
                  </div>
                );
              case "quote":
                return (
                  <blockquote key={key}>
                    <p>&ldquo;{block.text}&rdquo;</p>
                  </blockquote>
                );
              case "rich":
                // Same gap between the block's own paragraphs, headings, video and tables as between blocks.
                return (
                  <div
                    key={key}
                    className="[&>*+*]:mt-[1em] [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-[16px]"
                    dangerouslySetInnerHTML={{ __html: responsiveArticleHtml(block.html) }}
                  />
                );
              default:
                return null;
            }
          })}
          <div className="!mt-[40px] pt-[20px] border-t border-sapil-line flex flex-wrap items-center justify-between gap-[16px]" lang={locale}>
            {article.tags.length ? (
              <ul className="!list-none !ps-0 flex flex-wrap gap-[8px]" aria-label={t("content.tags")}>
                {article.tags.map((tag) => (
                  <li key={tag} className="!mt-0">
                    <SapilLink
                      href={`/blog/tag/${encodeURIComponent(tag)}`}
                      className="!no-underline inline-flex text-[13px] font-[500] rounded-full border border-sapil-line-2 bg-sapil-card py-[6px] px-[14px] !text-sapil-ink hover:border-sapil-ink"
                    >
                      {tag}
                    </SapilLink>
                  </li>
                ))}
              </ul>
            ) : (
              <span />
            )}
            <div className="flex flex-wrap items-center gap-[14px] text-[14px]">
              <span className="font-[600] text-sapil-ink">{t("content.share")}</span>
              {share.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("content.shareOn", { network: s.label })}
                  className="!no-underline !font-[500] !text-sapil-ink-2 hover:!text-sapil-accent"
                >
                  {s.label}
                </a>
              ))}
            </div>
          </div>
          {article.author && (article.author.bio || article.author.avatar) ? (
            <aside className="!mt-[32px] flex gap-[16px] rounded-sapil bg-sapil-card p-[20px]" aria-label={t("content.aboutAuthor")} lang={locale}>
              {article.author.avatar ? (
                <span className="relative block h-[64px] w-[64px] shrink-0 overflow-hidden rounded-full bg-sapil-sand">
                  <MediaImage src={article.author.avatar} alt={article.author.avatarAlt} fill sizes="64px" className="object-cover" />
                </span>
              ) : null}
              <div className="min-w-0">
                <p className={cx(EYEBROW, "!mt-0")}>{t("content.aboutAuthor")}</p>
                <p className="!mt-[4px] font-[600] text-sapil-ink">{article.author.name}</p>
                {article.author.role ? <p className="!mt-0 !text-[14px] text-sapil-muted">{article.author.role}</p> : null}
                {article.author.bio ? <p className="!mt-[8px] !text-[15px] text-sapil-ink-2">{article.author.bio}</p> : null}
                <SapilLink href={`/blog/author/${article.author.slug}`} className="!mt-[8px] inline-flex text-[14px] font-[600] !text-sapil-accent !no-underline">
                  {t("content.allByAuthor", { name: article.author.name })}
                </SapilLink>
              </div>
            </aside>
          ) : null}
          <p className="!mt-[32px]" lang={locale}>
            <Button variant="link" href={article.section ? `/blog/topic/${article.section.handle}` : "/blog"} LinkComponent={SapilLink} className="!no-underline">
              {article.section ? t("content.backToSection", { section: article.section.title }) : t("content.backToBlog")}
            </Button>
          </p>
        </div>
      </article>
      {article.related.length ? (
        <Wrap as="section" className="mt-[88px]" aria-labelledby="related-posts">
          <SectionHead id="related-posts" eyebrow={t("content.relatedEyebrow")} title={t("content.relatedTitle")} accent={t("content.relatedAccent")} />
          <div className="grid grid-cols-3 gap-[24px] max-1100:grid-cols-2 max-900:gap-[16px] max-600:grid-cols-1">
            {article.related.map((post) => (
              <SapilBlogPostCard key={post.slug} post={post} />
            ))}
          </div>
        </Wrap>
      ) : null}
    </div>
  );
}
