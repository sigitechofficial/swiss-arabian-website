"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import type { BlogListPage } from "@/features/blog/data/blogContent";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Breadcrumbs, Button, EYEBROW, Serif, Wrap, cx } from "../../ui";
import { SapilBlogPostCard } from "../../components/content/BlogPostCard";
import { SapilLink } from "../../components/shared/SapilLink";

/** A section link styled as Sapil's chip: a real address (crawlable), never a filter of this page only. */
function SectionChip({ href, label, count, current }: { href: string; label: string; count?: number; current: boolean }) {
  return (
    <SapilLink
      href={href}
      aria-current={current ? "page" : undefined}
      className={cx(
        "h-[40px] px-[16px] rounded-full border text-[14px] font-[500] inline-flex items-center gap-[8px] whitespace-nowrap [transition:all_.18s_var(--sapil-ease)]",
        current ? "bg-sapil-accent border-sapil-accent text-sapil-white" : "border-sapil-line-2 bg-sapil-card hover:border-sapil-ink",
      )}
    >
      {label}
      {count !== undefined ? <small className={cx("text-[12px]", current ?"text-sapil-on-dark" : "text-sapil-muted")}>{count}</small> : null}
    </SapilLink>
  );
}

/**
 * Sapil's `BlogPageView` (v9 blog): the Journal and its section, tag and author lists — section
 * chips (links), a featured post, a grid, pages. Words the admin set for the Journal page win;
 * otherwise Sapil's own wording.
 */
export function SapilBlogPage(props: BlogListPage) {
  const t = useSapilCopy();
  const { posts, page, totalPages, basePath, heading, sections, activeSection, kind, author, breadcrumbs } = props;
  const [featured, ...rest] = posts;
  const safePage = Math.max(1, Math.min(page, Math.max(totalPages, 1)));
  const hrefForPage = (p: number) => (p <= 1 ? basePath : `${basePath}?page=${p}`);
  const ownWords = kind === "journal" && !props.headingFromAdmin;

  return (
    <Wrap as="div" className="w-full pb-[88px]">
      <Breadcrumbs
        label={t("content.breadcrumb")}
        items={breadcrumbs.map((c) => ({ label: c.label, href: c.href }))}
        LinkComponent={SapilLink}
      />
      <header className="text-center max-w-[720px] mt-[24px] mx-auto mb-[36px]">
        {kind === "author" && author?.avatar ? (
          <span className="relative mx-auto mb-[16px] block h-[88px] w-[88px] overflow-hidden rounded-full bg-sapil-sand">
            <MediaImage src={author.avatar} alt={author.avatarAlt} fill sizes="88px" className="object-cover" />
          </span>
        ) : null}
        <p className={EYEBROW}>{ownWords ? t("content.blogEyebrow") : heading.eyebrow}</p>
        <h1 className="font-sapil-display !font-[400] text-[clamp(32px,4.8vw,67px)] !leading-[1] mt-[14px] mb-[12px]">
          {ownWords ? (
            <>
              {t("content.blogTitle")} <Serif>{t("content.blogAccent")}</Serif>
            </>
          ) : (
            heading.title
          )}
        </h1>
        {ownWords ? (
          <p className="text-sapil-ink-2 text-[15px]">{t("content.blogLead")}</p>
        ) : heading.subtitle ? (
          <p className="text-sapil-ink-2 text-[15px]">{heading.subtitle}</p>
        ) : null}
        {kind === "author" && author?.bio ? <p className="mt-[12px] text-sapil-ink-2 text-[14px]">{author.bio}</p> : null}
        {sections.length > 1 && (kind === "journal" || kind === "section") ? (
          <nav className="flex justify-center flex-wrap gap-[8px] mt-[24px]" aria-label={t("content.sections")}>
            <SectionChip href="/blog" label={t("content.blogAll")} current={!activeSection} />
            {sections.map((s) => (
              <SectionChip key={s.handle} href={`/blog/topic/${s.handle}`} label={s.title} count={s.posts} current={activeSection === s.handle} />
            ))}
          </nav>
        ) : null}
      </header>
      {featured ? (
        <>
          <SapilBlogPostCard post={featured} big eager={safePage === 1} />
          {rest.length ? (
            <div className="grid grid-cols-3 gap-[24px] max-1100:grid-cols-2 max-900:gap-[16px] max-600:grid-cols-1">
              {rest.map((post) => (
                <SapilBlogPostCard key={`${post.language}:${post.slug}`} post={post} />
              ))}
            </div>
          ) : null}
        </>
      ) : (
        <div className="border border-dashed border-sapil-line-2 rounded-sapil p-[48px] text-center text-sapil-ink-2">
          <b className="block font-sapil-serif font-[400] text-[20px] text-sapil-ink mb-[6px]">{t("content.blogEmptyTitle")}</b>
          {t("content.blogEmptyText")}
        </div>
      )}
      {totalPages > 1 ? (
        <nav aria-label={t("content.pagination")} className="flex flex-wrap items-center justify-center gap-[16px] mt-[40px] text-[14px] text-sapil-ink-2">
          {safePage > 1 ? (
            <Button variant="line" href={hrefForPage(safePage - 1)} LinkComponent={SapilLink} rel="prev">
              {t("content.newer")}
            </Button>
          ) : null}
          <span aria-current="page">{t("content.pageOf", { page: safePage, total: totalPages })}</span>
          {safePage < totalPages ? (
            <Button variant="line" href={hrefForPage(safePage + 1)} LinkComponent={SapilLink} rel="next">
              {t("content.older")}
            </Button>
          ) : null}
        </nav>
      ) : null}
    </Wrap>
  );
}
