import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { permanentPageRedirect } from "@/lib/i18n/pageRedirect";
import { breadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { loadStore } from "@/features/stores/routes/storeRouteData";
import { storePageJsonLd } from "@/features/stores/utils/storeJsonLd";
import { storeAreaPath, storePath, storesPath } from "@/features/stores/utils/storeLinks";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { absoluteUrl, requestSiteBase } from "@/lib/seo/requestOrigin";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { withLocalePrefix } from "@/lib/i18n/localePath";
import { CatalogJsonLd, StorePageView } from "@brand-ui";
import { requireBrandFeature } from "@/lib/brand/featureGate";

type Params = { params: Promise<{ area: string; store: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  requireBrandFeature("storeLocator");
  const { store: slug } = await params;
  const { store } = await loadStore(slug);
  if (!store || store.gone) return { robots: { index: false, follow: true } };
  const { t } = await routeTranslator();
  const meta = await pageMetadata({
    path: storePath(store),
    title: store.seoTitle || store.name,
    description: store.seoDescription || t("stores.storeMetaDescription", { name: store.name, address: store.address }),
  });
  // A closed shop's page stays for visitors (with nearby shops) but leaves search results.
  return store.openState === "CLOSED_PERMANENTLY" ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function StorePage({ params }: Params) {
  const localeConfig = await serverLocaleConfig();
  requireBrandFeature("storeLocator");
  const { area, store: slug } = await params;
  const { locale, store } = await loadStore(slug);
  if (!store) notFound();
  // Closed for good over 90 days ago: send visitors (and search engines) to the area page.
  if (store.gone) await permanentPageRedirect(storeAreaPath(store.areaSlug), locale, localeConfig);
  // The store moved to another area (or the address was typed wrong): one address per store.
  if (store.areaSlug !== area) await permanentPageRedirect(storePath(store), locale, localeConfig);

  const { t, brandName } = await routeTranslator();
  const origin = await requestSiteBase();
  const url = (path: string) => absoluteUrl(origin, withLocalePrefix(path, locale, localeConfig));
  return (
    <>
      <CatalogJsonLd
        data={breadcrumbJsonLd([
          { name: t("home"), url: url("/") },
          { name: t("pages.stores.title"), url: url(storesPath()) },
          { name: store.area.name, url: url(storeAreaPath(store.areaSlug)) },
          { name: store.name, url: url(storePath(store)) },
        ])}
      />
      <CatalogJsonLd data={storePageJsonLd(store, url(storePath(store)), brandName)} />
      <StorePageView store={store} />
    </>
  );
}
