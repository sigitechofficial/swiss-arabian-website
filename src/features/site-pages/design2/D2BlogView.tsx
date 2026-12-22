import { SizedImage } from "@/components/ui/SizedImage";
import type { BlogListPage, BlogPost } from "@/features/blog/data/blogContent";
import { paginationItems } from "@/features/blog/components/BlogPagination";
import { articleDate } from "@/features/blog/utils/blogDates";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";
import type { Translator } from "@/lib/i18n/messages";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { D2Hero, d2Href } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

/**
 * The Journal, Design 2 (Website → Page designs): the same list Design 1 shows — the Journal page's
 * own words and picture (Website → Blog → Journal page), its posts, sections and pages — drawn as the
 * design: the latest article over the banner, the cards, a "try them in person" tile (the page's own
 * call to action, Website → Design 2 pages → Journal) and the page numbers.
 */
export function D2BlogView({
  data,
  t,
  locale,
  sections,
}: {
  data: BlogListPage;
  t: Translator;
  locale: string;
  sections: D2Section[];
}) {
  const { posts, page, totalPages, total, basePath, heading, activeSection } = data;
  const safePage = Math.max(1, Math.min(page, Math.max(totalPages, 1)));
  const hrefForPage = (p: number) => (p <= 1 ? basePath : `${basePath}?page=${p}`);
  // The newest article leads on the first page of the Journal itself.
  const featured = data.kind === "journal" && safePage === 1 ? (posts[0] ?? null) : null;
  const list = featured ? posts.slice(1) : posts;
  const tile = sections.find((section) => section.type === "CTA_BAND");
  const tileHref = tile && tile.type === "CTA_BAND" ? d2Href(tile.config.link) : null;
  const meta = (post: BlogPost) =>
    [articleDate(post.publishedAt, locale) || null, t("blog.readingTime", { count: post.readingMinutes })]
      .filter(Boolean)
      .join(" · ");

  return (
    <div className="bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso">
      <D2Hero
        config={{
          eyebrow: heading.eyebrow,
          title: heading.title,
          intro: heading.subtitle,
          image: heading.image,
          imageAlt: heading.imageAlt,
          mobileImage: null,
        }}
        breadcrumb={{
          homeLabel: t("home"),
          label: data.breadcrumbs[data.breadcrumbs.length - 1]?.label ?? heading.title,
          ariaLabel: t("designPages.breadcrumb"),
        }}
      />
      {featured ? (
        <section className="d2-gutter">
          <article
            lang={featured.fallback ? featured.language : undefined}
            className="relative -mt-7 flex flex-col gap-4 d2-card px-5 py-6 md:-mt-14 md:flex-row md:items-end md:justify-between md:gap-10 md:p-8"
          >
            <div className="flex max-w-180 flex-col gap-2">
              <p className="d2-eyebrow text-d2-copper">{t("designPages.latestArticle", { date: meta(featured) })}</p>
              <h2 className="text-title-lg leading-8 font-normal text-balance md:text-display-sm md:leading-9">
                <LocaleLink href={`/blog/${featured.slug}`} className="hover:text-d2-copper">
                  {featured.title}
                </LocaleLink>
              </h2>
              {featured.excerpt ? <p className="line-clamp-2 text-body-lg leading-6.75 text-d2-cocoa">{featured.excerpt}</p> : null}
            </div>
            <LocaleLink
              href={`/blog/${featured.slug}`}
              className="d2-btn d2-btn-primary shrink-0 self-start md:self-end"
              aria-label={t("blog.readArticleNamed", { title: featured.title })}
            >
              {t("blog.readArticle")}
            </LocaleLink>
          </article>
        </section>
      ) : null}

      <section className="d2-gutter py-16 md:py-20">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="text-display-sm leading-8 font-normal md:text-display md:leading-10.5">{t("blog.all.label")}</h2>
          <p className="text-body text-d2-cocoa">{t("blog.all.count", { count: total })}</p>
        </div>
        {data.sections.length > 1 ? (
          <nav aria-label={t("blog.sections.label")} className="mt-6 flex flex-wrap gap-2.5">
            {[{ handle: null, title: t("blog.sections.all"), href: "/blog" }, ...data.sections.map((s) => ({ handle: s.handle, title: s.title, href: `/blog/topic/${s.handle}` }))].map(
              (link) => (
                <LocaleLink
                  key={link.handle ?? "all"}
                  href={link.href}
                  aria-current={(link.handle ?? null) === activeSection ? "page" : undefined}
                  className="inline-flex min-h-11 items-center rounded-full border border-d2-line-strong bg-white px-5 text-body text-d2-espresso hover:border-d2-espresso aria-[current=page]:border-d2-espresso aria-[current=page]:bg-d2-espresso aria-[current=page]:text-white"
                >
                  {link.title}
                </LocaleLink>
              ),
            )}
          </nav>
        ) : null}
        {list.length || tile ? (
          <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((post) => (
              <li key={`${post.language}:${post.slug}`} lang={post.fallback ? post.language : undefined} className="flex flex-col overflow-hidden d2-card">
                <LocaleLink href={`/blog/${post.slug}`} tabIndex={-1} aria-hidden="true" className="block aspect-[3/2] overflow-hidden bg-d2-linen">
                  {post.image ? (
                    <SizedImage
                      src={post.image}
                      alt=""
                      width={480}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="size-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                    />
                  ) : null}
                </LocaleLink>
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <p className="text-label text-d2-cocoa">{meta(post)}</p>
                  <h3 className="text-title-sm leading-6.5 font-medium">
                    <LocaleLink href={`/blog/${post.slug}`} className="hover:text-d2-copper">
                      {post.title}
                    </LocaleLink>
                  </h3>
                  {post.excerpt ? <p className="line-clamp-3 text-body leading-6 text-d2-cocoa">{post.excerpt}</p> : null}
                </div>
              </li>
            ))}
            {tile && tile.type === "CTA_BAND" ? (
              <li className="flex flex-col justify-end gap-3 rounded-2xl bg-d2-espresso p-7 text-white">
                {tile.config.eyebrow ? <p className="d2-eyebrow text-d2-gold-light">{tile.config.eyebrow}</p> : null}
                <h3 className="text-title-lg leading-8 font-normal">{tile.config.heading}</h3>
                {tile.config.body ? <p className="text-body leading-6 text-d2-on-dark">{tile.config.body}</p> : null}
                {tileHref ? (
                  <CmsCtaLink href={tileHref} className="mt-2 inline-flex min-h-10 items-center self-start rounded-full bg-d2-gold-light px-5 text-body font-medium text-d2-espresso hover:bg-d2-ivory">
                    {tile.config.ctaLabel}
                  </CmsCtaLink>
                ) : null}
              </li>
            ) : null}
          </ul>
        ) : (
          <p className="mt-12 text-center text-body-lg text-d2-cocoa">{t("blog.all.soon")}</p>
        )}
        {totalPages > 1 ? (
          <nav aria-label={t("blog.pagination.label")} className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {paginationItems(safePage, totalPages).map((n, i) =>
              n === "gap" ? (
                <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-d2-cocoa">
                  …
                </span>
              ) : n === safePage ? (
                <span key={n} aria-current="page" className="inline-flex size-9 items-center justify-center rounded-full bg-d2-espresso text-label text-white">
                  {n}
                </span>
              ) : (
                <LocaleLink
                  key={n}
                  href={hrefForPage(n)}
                  aria-label={t("blog.pagination.page", { page: n })}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-d2-line-strong text-label hover:border-d2-espresso"
                >
                  {n}
                </LocaleLink>
              ),
            )}
            {safePage < totalPages ? (
              <LocaleLink
                href={hrefForPage(safePage + 1)}
                rel="next"
                className="inline-flex h-9 items-center rounded-full border border-d2-line-strong px-4 text-label hover:border-d2-espresso"
              >
                {t("pagination.next")}
              </LocaleLink>
            ) : null}
          </nav>
        ) : null}
      </section>
    </div>
  );
}
