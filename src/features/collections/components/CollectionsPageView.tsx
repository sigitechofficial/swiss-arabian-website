"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { PageLoading } from "@/components/ui";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { stripHtml } from "@/features/catalog/utils/stripHtml";
import type { CatalogCollection } from "@/features/catalog/api/catalog.service";
import { useCatalogCollections } from "../hooks/useCatalogCollections";

/**
 * `initial` is the server-rendered list for the request market, so the page
 * (and its links) is in the first HTML search engines read.
 */
export function CollectionsPageView({
  initial,
  title,
}: {
  initial?: { zoneCode: string; collections: CatalogCollection[] } | null;
  /** The page's own heading (the admin's page title); default: "Collections" in the page's language. */
  title?: string;
}) {
  const t = useShopCopy();
  const { collections: data, loading } = useCatalogCollections(initial);

  if (loading) return <PageLoading shape="grid" label={t("loadingLabel.collections")} fill />;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12">
      <h1 className="capitalize font-display text-4xl text-sa-primary">{title || t("pages.collections.heading")}</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data ?? []).map((collection) => (
          <LocaleLink
            key={collection.slug}
            href={`/collections/${collection.slug}`}
            className="flex h-full flex-col rounded-lg border border-sa-border bg-surface p-6"
          >
            <h2 className="text-lg font-bold text-sa-primary">{titleWords(collection.name)}</h2>
            {/* Descriptions are HTML from the store: show a short plain-text summary. */}
            {stripHtml(collection.description) ? (
              <p className="mt-1 line-clamp-3 text-sm text-sa-secondary">
                {stripHtml(collection.description)}
              </p>
            ) : null}
            <p className="mt-3 text-sm text-sa-muted">{t("catalog.productCount", { count: collection.productCount ?? 0 })}</p>
          </LocaleLink>
        ))}
      </div>
    </section>
  );
}
