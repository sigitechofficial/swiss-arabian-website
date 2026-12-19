import { MediaImage } from "@/components/ui/MediaImage";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import type { BlogPost } from "../data/blogContent";
import { articleDate } from "../utils/blogDates";

/**
 * Figma Post Card: picture, section, title, excerpt, author · date · reading time, "Read article"
 * (server component). A card shown in another language than the page's (no translation yet)
 * marks its text with that language, so screen readers and search engines read it right.
 */
export async function BlogPostCard({ post }: { post: BlogPost }) {
  const href = `/blog/${post.slug}`;
  const { t, locale } = await routeTranslator();
  const date = articleDate(post.publishedAt, locale);
  const lang = post.fallback ? post.language : undefined;

  return (
    <article className="flex h-full flex-col" lang={lang}>
      <LocaleLink href={href} className="relative block aspect-[405/270] w-full overflow-hidden bg-sa-surface" tabIndex={-1} aria-hidden>
        {post.image ? (
          <MediaImage
            src={post.image}
            alt=""
            fill
            className="object-contain transition-transform duration-500 hover:scale-[1.02]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 405px"
          />
        ) : null}
      </LocaleLink>
      <div className="flex flex-1 flex-col gap-2 pt-4">
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          {post.section ? (
            <LocaleLink
              href={`/blog/topic/${post.section.handle}`}
              className="self-start text-caption font-bold uppercase tracking-[0.14em] text-gold-text hover:opacity-80"
            >
              {post.section.title}
            </LocaleLink>
          ) : null}
          <h2 className="font-sans text-body-lg font-semibold leading-[1.4] text-sa-primary">
            <LocaleLink href={href} className="transition-opacity hover:opacity-80">
              {post.title}
            </LocaleLink>
          </h2>
          <p className="line-clamp-3 text-label leading-[1.65] text-sa-muted">{post.excerpt}</p>
          <p className="text-caption text-sa-muted">
            {[
              post.author ? t("blog.byline", { author: post.author.name }) : null,
              date || null,
              t("blog.readingTime", { count: post.readingMinutes }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <LocaleLink
          href={href}
          className="mt-auto inline-flex text-caption font-bold uppercase tracking-[0.12em] text-terra transition-colors hover:opacity-80"
          aria-label={t("blog.readArticleNamed", { title: post.title })}
        >
          {t("blog.readArticle")} <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
        </LocaleLink>
      </div>
    </article>
  );
}
