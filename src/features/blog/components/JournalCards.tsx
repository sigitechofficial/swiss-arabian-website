import type { ReactNode } from "react";
import { SizedImage } from "@/components/ui/SizedImage";
import type { Translator } from "@/lib/i18n/messages";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { BlogRelated } from "../data/blogContent";
import { articleDate } from "../utils/blogDates";

/** "24 March 2026 · 4 min read": the parts that are known. */
export function journalMeta(
  post: Pick<BlogRelated, "publishedAt" | "readingMinutes">,
  t: Translator,
  locale: string,
): string {
  return [
    articleDate(post.publishedAt, locale) || null,
    post.readingMinutes ? t("blog.readingTime", { count: post.readingMinutes }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * The Journal's article cards: the Journal page (Design 2) and "You may also like" under an article
 * (owner, 2026-12-31: the same cards on both). White on the cream page without a border, the picture
 * filling the top at 3:2, date and reading time, title, excerpt; cards of a row are equally high. The
 * title's link covers the whole card. `children`: more tiles after the articles (Journal's own call).
 */
export function JournalCards({
  posts,
  t,
  locale,
  className = "",
  children,
}: {
  posts: BlogRelated[];
  t: Translator;
  locale: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <ul className={`grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
      {posts.map((post) => {
        const meta = journalMeta(post, t, locale);
        return (
          <li
            key={`${post.language ?? ""}:${post.slug}`}
            lang={post.fallback ? post.language : undefined}
            className="group relative flex flex-col overflow-hidden d2-card"
          >
            <div className="aspect-[3/2] overflow-hidden bg-d2-linen">
              {post.image ? (
                <SizedImage
                  src={post.image}
                  alt=""
                  width={480}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
                />
              ) : null}
            </div>
            <div className="flex flex-1 flex-col gap-1.5 p-5">
              {meta ? <p className="text-caption leading-4.5 text-d2-cocoa">{meta}</p> : null}
              <h3 className="text-body leading-5.5 font-medium text-d2-espresso">
                <LocaleLink
                  href={`/blog/${post.slug}`}
                  className="group-hover:text-d2-copper after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-d2-copper"
                >
                  {post.title}
                </LocaleLink>
              </h3>
              {post.excerpt ? <p className="line-clamp-3 text-label leading-5 text-d2-cocoa">{post.excerpt}</p> : null}
            </div>
          </li>
        );
      })}
      {children}
    </ul>
  );
}
