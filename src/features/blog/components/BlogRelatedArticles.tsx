import { routeTranslator } from "@/lib/i18n/routeLocale";
import type { BlogRelated } from "../data/blogContent";
import { JournalCards } from "./JournalCards";

/** "You may also like" under an article, in the Journal's own cards (server component). */
export async function BlogRelatedArticles({ items }: { items: BlogRelated[] }) {
  if (!items.length) return null;
  const { t, locale } = await routeTranslator();

  return (
    <section
      className="border-t border-sa-border px-4 pb-10 pt-8 sm:px-6 sm:pb-12 sm:pt-10 lg:px-10"
      aria-label={t("blog.related.label")}
    >
      <p className="text-center text-caption font-medium uppercase tracking-[0.16em] text-gold-text">
        {t("blog.related.title")}
      </p>
      <JournalCards posts={items} t={t} locale={locale} className="mx-auto mt-5 max-w-[1200px] sm:mt-6" />
    </section>
  );
}
