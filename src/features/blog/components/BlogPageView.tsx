import { Reveal, InViewItem } from "@/components/motion";
import { MediaImage } from "@/components/ui/MediaImage";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { NewsletterSection } from "@/features/home/components/NewsletterSection";
import type { BlogListPage } from "../data/blogContent";
import { BlogHero } from "./BlogHero";
import { BlogPagination } from "./BlogPagination";
import { BlogPostCard } from "./BlogPostCard";

/**
 * Figma 796:6987 — the Journal and its section, tag and author lists, desktop / tablet / mobile.
 * A server component (UAE-G377): static text, no component code sent to the browser; the motion
 * wrappers and the newsletter form are the only client parts. Section links are real addresses
 * (crawlable, shareable), never a filter of the current page only.
 */
export async function BlogPageView(props: BlogListPage) {
  const { t } = await routeTranslator();
  const { posts, page, totalPages, total, basePath, heading, sections, activeSection, author, kind } = props;
  const safePage = Math.max(1, Math.min(page, Math.max(totalPages, 1)));
  const hrefForPage = (p: number) => (p <= 1 ? basePath : `${basePath}?page=${p}`);

  return (
    <div className="bg-page">
      <BlogHero eyebrow={heading.eyebrow} title={heading.title} subtitle={heading.subtitle} image={heading.image} imageAlt={heading.imageAlt} />

      {kind === "author" && author ? (
        <section className="mx-auto flex w-full max-w-[1280px] items-center gap-4 px-4 pt-8 sm:px-6 lg:px-10" aria-label={t("blog.author.about")}>
          {author.avatar ? (
            <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-full bg-sa-surface">
              <MediaImage src={author.avatar} alt={author.avatarAlt} fill className="object-cover" sizes="64px" />
            </span>
          ) : null}
          <div className="min-w-0">
            {author.role ? <p className="text-caption font-bold uppercase tracking-[0.14em] text-gold-text">{author.role}</p> : null}
            {author.bio ? <p className="mt-1 max-w-[720px] text-body-sm leading-[1.7] text-sa-muted">{author.bio}</p> : null}
            {author.links.length ? (
              <ul className="mt-2 flex flex-wrap gap-3 text-caption">
                {author.links.map((href) => (
                  <li key={href}>
                    <a href={href} rel="me noopener" target="_blank" className="text-terra underline-offset-2 hover:underline">
                      {new URL(href).hostname.replace(/^www\./, "")}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}

      <section
        className="mx-auto w-full max-w-[1280px] px-4 pb-10 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pb-14 lg:pt-10"
        aria-label={t("blog.all.label")}
      >
        {sections.length > 1 && (kind === "journal" || kind === "section") ? (
          <nav aria-label={t("blog.sections.label")} className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
            <SectionLink href="/blog" active={!activeSection} label={t("blog.sections.all")} />
            {sections.map((s) => (
              <SectionLink key={s.handle} href={`/blog/topic/${s.handle}`} active={activeSection === s.handle} label={s.title} count={s.posts} />
            ))}
          </nav>
        ) : null}

        <header className="flex items-end justify-between gap-4 border-b border-sa-border pb-6">
          <h2 className="font-sans text-title-lg font-light tracking-[0.02em] text-sa-primary sm:text-display-sm">
            {kind === "journal" ? t("blog.all.title") : heading.title}
          </h2>
          <p className="shrink-0 pb-1 text-caption font-semibold uppercase tracking-[0.14em] text-sa-muted">
            {t("blog.all.count", { count: total })}
          </p>
        </header>

        {posts.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-8 sm:mt-10 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-12">
            {posts.map((post) => (
              <InViewItem key={`${post.language}:${post.slug}`}>
                <BlogPostCard post={post} />
              </InViewItem>
            ))}
          </div>
        ) : (
          <p className="mt-16 text-center text-body-sm text-sa-muted">{t("blog.all.soon")}</p>
        )}

        {totalPages > 1 ? (
          <div className="mt-10 border-t border-sa-border pt-8 sm:mt-12 sm:pt-10">
            <BlogPagination page={safePage} totalPages={totalPages} hrefForPage={hrefForPage} />
          </div>
        ) : null}
      </section>

      <Reveal>
        <NewsletterSection />
      </Reveal>
    </div>
  );
}

function SectionLink({ href, label, active, count }: { href: string; label: string; active: boolean; count?: number }) {
  return (
    <LocaleLink
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 border px-4 text-caption font-semibold uppercase tracking-[0.12em] transition-colors ${
        active ? "border-sa-primary bg-sa-primary text-white" : "border-sa-border text-sa-primary hover:border-sa-primary"
      }`}
    >
      {label}
      {count !== undefined ? <span className={active ? "text-white/70" : "text-sa-muted"}>{count}</span> : null}
    </LocaleLink>
  );
}
