import Image from "next/image";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { routeTranslator } from "@/lib/i18n/routeLocale";

import type { BlogPost } from "../data/blogContent";

type BlogPostCardProps = {
  post: BlogPost;
};

/** Figma Post Card — thumbnail, category, title, excerpt, "Read article" (server component). */
export async function BlogPostCard({ post }: BlogPostCardProps) {
  const href = `/blog/${post.slug}`;
  const { t: copy } = await routeTranslator();

  return (
    <article className="flex h-full flex-col">
      <LocaleLink
        href={href}
        className="relative block aspect-[405/270] w-full overflow-hidden"
      >
        <Image
          src={post.image}
          alt=""
          fill
          className="object-cover transition-transform duration-500 hover:scale-[1.02]"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 405px"
        />
      </LocaleLink>
      <div className="flex flex-1 flex-col gap-2 pt-4">
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <p className="text-caption font-bold uppercase tracking-[0.14em] text-gold-text">
            {post.category}
          </p>
          <h2 className="font-sans text-body-lg font-semibold leading-[1.4] text-sa-primary">
            <LocaleLink
              href={href}
              className="transition-opacity hover:opacity-80"
            >
              {post.title}
            </LocaleLink>
          </h2>
          <p className="line-clamp-3 text-label leading-[1.65] text-sa-muted">
            {post.excerpt}
          </p>
        </div>
        <LocaleLink
          href={href}
          className="mt-auto inline-flex text-caption font-bold uppercase tracking-[0.12em] text-terra transition-colors hover:opacity-80"
        >
          {copy("blog.readArticle")} <span aria-hidden="true">→</span>
        </LocaleLink>
      </div>
    </article>
  );
}
