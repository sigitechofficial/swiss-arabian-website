import { MediaImage } from "@/components/ui/MediaImage";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { routeTranslator } from "@/lib/i18n/routeLocale";

type RelatedItem = {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt?: string;
};

/** Figma related grid — You may also like (server component). */
export async function BlogRelatedArticles({ items }: { items: RelatedItem[] }) {
  if (!items.length) return null;
  const { t } = await routeTranslator();

  return (
    <section
      className="border-t border-sa-border px-4 pb-14 pt-12 sm:px-6 sm:pb-16 sm:pt-14 lg:px-10"
      aria-label={t("blog.related.label")}
    >
      <p className="text-center text-caption font-bold uppercase tracking-[0.2em] text-gold-text">
        {t("blog.related.title")}
      </p>
      <div className="mx-auto mt-8 grid max-w-[1200px] grid-cols-1 gap-8 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {items.map((item) => (
          <LocaleLink
            key={item.slug}
            href={`/blog/${item.slug}`}
            className="group flex flex-col"
          >
            <div className="relative aspect-[381/253] w-full overflow-hidden bg-sa-surface">
              {item.image ? <MediaImage
                src={item.image}
                alt=""
                fill
                className="object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 381px"
              /> : null}
            </div>
            <h3 className="mt-4 font-sans text-body-lg font-semibold leading-[1.35] text-sa-primary transition-opacity group-hover:opacity-80 sm:text-title-sm">
              {item.title}
            </h3>
            <p className="mt-3 line-clamp-2 text-label leading-[1.6] text-sa-muted sm:text-label">
              {item.excerpt}
            </p>
          </LocaleLink>
        ))}
      </div>
    </section>
  );
}
