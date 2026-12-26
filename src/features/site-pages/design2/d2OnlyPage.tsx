import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { getTranslator } from "@/lib/i18n/messages";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { pageMetadata } from "@/lib/seo/pageSeo";
import type { PageKey } from "@/lib/site/pageDesigns.core";
import { fetchWebsiteForm } from "@/features/website-forms/api/websiteForm.service";
import { WebsiteForm } from "@/features/website-forms/components/WebsiteForm";
import type { WebsiteFormKey } from "@/features/website-forms/types";
import { fetchSupportContact } from "@/features/support/api/supportContact.service";
import { CatalogJsonLd } from "@brand-ui";
import { D2CourierLookup } from "./D2CourierLookup";
import { marketTrackingCouriers } from "./courierTracking";
import { D2SitePage } from "./D2SitePage";
import { loadD2Page } from "./loadD2Page";

/**
 * Pages that exist only in Design 2 (Track with courier, Join our team, Become a sales partner):
 * Design 1 sent shoppers elsewhere (the courier's site, the application forms). Without Design 2
 * chosen and published the address is not a page (404), so nothing half-made is ever shown.
 */
/** Pages with a form of our own once staff switch it on (admin → Website → Forms). */
const PAGE_FORMS: Partial<Record<PageKey, WebsiteFormKey>> = {
  "join-our-team": "join-our-team",
  "sales-partner": "sales-partner",
};

async function load(pageKey: PageKey) {
  const { locale, zoneCode } = await resolveRequestCatalogMarket();
  const sections = await loadD2Page(pageKey, locale, zoneCode);
  return { locale, zoneCode, sections };
}

export async function d2OnlyMetadata(pageKey: PageKey, path: string): Promise<Metadata> {
  const { sections } = await load(pageKey);
  const hero = sections?.find((section) => section.type === "PAGE_HERO");
  if (!hero || hero.type !== "PAGE_HERO") return { robots: { index: false, follow: true } };
  return pageMetadata({ path, title: hero.config.title, description: hero.config.intro ?? hero.config.title });
}

export async function D2OnlyPage({ pageKey, path }: { pageKey: PageKey; path: string }) {
  const { locale, zoneCode, sections } = await load(pageKey);
  if (!sections || !zoneCode) notFound();
  const t = await getTranslator(locale);
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  const title = hero && hero.type === "PAGE_HERO" ? hero.config.title : "";
  let lead = null;
  let leadReplacesCta = false;
  if (pageKey === "track-courier") {
    lead = <D2CourierLookup couriers={await marketTrackingCouriers(zoneCode)} />;
  }
  const formKey = PAGE_FORMS[pageKey];
  // Off, or the backend did not answer: the page keeps the button to the form used before.
  const form = formKey ? await fetchWebsiteForm(formKey, zoneCode, locale).catch(() => null) : null;
  if (form) {
    lead = <WebsiteForm form={form} zoneCode={zoneCode} />;
    leadReplacesCta = true;
  }
  const contact = await fetchSupportContact(zoneCode, locale).catch(() => null);
  return (
    <>
      <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: title, path })} />
      <D2SitePage t={t} sections={sections} lead={lead} leadReplacesCta={leadReplacesCta} whatsappUrl={contact?.whatsappUrl ?? null} />
    </>
  );
}
