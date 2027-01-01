import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { TrackLookupView } from "@brand-ui";
import { D2Hero, D2SectionList } from "@/features/site-pages/design2/D2Sections";
import { D2TrackLookup } from "@/features/site-pages/design2/D2TrackLookup";
import { loadD2Page } from "@/features/site-pages/design2/loadD2Page";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await routeTranslator();
  const base = await pageMetadata({
    path: "/track",
    title: t("pages.track.title"),
    description: t("pages.track.description"),
  });
  // A lookup form, not content: kept out of search.
  return { ...base, robots: { index: false, follow: true } };
}

export default async function TrackLookupPage() {
  const [{ locale, t }, { zoneCode }] = await Promise.all([routeTranslator(), resolveRequestCatalogMarket()]);
  // Website → Page designs: Design 2 when chosen and published, else Design 1.
  const design2 = await loadD2Page("track", locale, zoneCode);
  const hero = design2?.find((section) => section.type === "PAGE_HERO");
  if (!design2 || !hero || hero.type !== "PAGE_HERO") return <TrackLookupView />;
  return (
    <div className="medium-only bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso">
      {/* The small header of the contact page (owner 2027-01-01). */}
      <D2Hero
        compact
        smallTitle
        config={hero.config}
        breadcrumb={{ homeLabel: t("home"), label: hero.config.title, ariaLabel: t("designPages.breadcrumb") }}
      />
      <D2TrackLookup />
      <D2SectionList dense sections={design2.filter((section) => section !== hero)} t={t} whatsappUrl={null} />
    </div>
  );
}
