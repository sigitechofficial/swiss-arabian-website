import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { getTranslator } from "@/lib/i18n/messages";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { pageMetadata } from "@/lib/seo/pageSeo";
import type { PageKey } from "@/lib/site/pageDesigns.core";
import { fetchWebsiteForm } from "@/features/website-forms/api/websiteForm.service";
import type { BuiltInFormKey } from "@/features/website-forms/types";
import { fetchSupportContact } from "@/features/support/api/supportContact.service";
import { CatalogJsonLd, SitePageRoute } from "@brand-ui";
import { loadMarketFixedPage, marketFixedPageMetadata } from "../marketFixedPage";
import { FORM_PAGES, isTextFormPage, pickMarketPage } from "../utils/pickMarketPage";
import { D2CourierLookup } from "./D2CourierLookup";
import { marketTrackingCouriers } from "./courierTracking";
import { D2SectionList } from "./D2Sections";
import { D2SitePage } from "./D2SitePage";
import { OneCardFormPage } from "./formPages/OneCardFormPage";
import { loadD2Page } from "./loadD2Page";
import type { D2Section } from "./sitePageSections";

/**
 * Pages that exist only in Design 2 (Track with courier, Join our team, Become a sales partner):
 * Design 1 sent shoppers elsewhere (the courier's site, the application forms). Without Design 2
 * chosen and published the address is not a page (404), so nothing half-made is ever shown.
 */
/** Pages with a form of our own once staff switch it on (admin → Website → Forms). */
const PAGE_FORMS: Partial<Record<PageKey, BuiltInFormKey>> = {
  "join-our-team": "join-our-team",
  "sales-partner": "sales-partner",
};

/**
 * With a form of our own the page keeps to as few words as it can (owner, 2026-12-31): the facts, steps and
 * links staff published around it are not shown. Any other section stands under the form.
 */
const LEFT_OUT: ReadonlySet<D2Section["type"]> = new Set(["FACT_CARDS", "STEPS", "LINK_CARDS"]);

/** Kept outside the calls: the page's loader is remembered per picker. */
const textFormPagePickers = {
  "join-our-team": (pages: Parameters<typeof pickMarketPage>[0]) => pickMarketPage(pages, [FORM_PAGES["join-our-team"].handle]),
  "sales-partner": (pages: Parameters<typeof pickMarketPage>[0]) => pickMarketPage(pages, [FORM_PAGES["sales-partner"].handle]),
};

async function load(pageKey: PageKey) {
  const { locale, zoneCode } = await resolveRequestCatalogMarket();
  const sections = await loadD2Page(pageKey, locale, zoneCode);
  return { locale, zoneCode, sections };
}

export async function d2OnlyMetadata(pageKey: PageKey, path: string): Promise<Metadata> {
  if (isTextFormPage(pageKey)) {
    const { locale, page } = await loadMarketFixedPage(path, textFormPagePickers[pageKey]);
    return page ? marketFixedPageMetadata(path, locale, page) : { robots: { index: false, follow: true } };
  }
  const { sections } = await load(pageKey);
  const hero = sections?.find((section) => section.type === "PAGE_HERO");
  if (!hero || hero.type !== "PAGE_HERO") return { robots: { index: false, follow: true } };
  return pageMetadata({ path, title: hero.config.title, description: hero.config.intro ?? hero.config.title });
}

export async function D2OnlyPage({ pageKey, path }: { pageKey: PageKey; path: string }) {
  // A brand without this page's design shows its own text page of that name, with the form staff put on it.
  if (isTextFormPage(pageKey)) return <SitePageRoute kind="PAGE" handle={FORM_PAGES[pageKey].handle} address={path} />;
  const { locale, zoneCode, sections } = await load(pageKey);
  if (!sections || !zoneCode) notFound();
  const t = await getTranslator(locale);
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  const title = hero && hero.type === "PAGE_HERO" ? hero.config.title : "";
  const lead = pageKey === "track-courier" ? <D2CourierLookup couriers={await marketTrackingCouriers(zoneCode)} /> : null;
  const formKey = PAGE_FORMS[pageKey];
  // Off: the page keeps the button to the form used before. A failed read fails the page (it is stored).
  const form = formKey ? await fetchWebsiteForm(formKey, zoneCode, locale) : null;
  const contact = await fetchSupportContact(zoneCode, locale).catch(() => null);
  const whatsappUrl = contact?.whatsappUrl ?? null;
  // The card that sent people to the form used before is not shown beside the form itself.
  const others = sections.filter(
    (section, index) =>
      section !== hero && !LEFT_OUT.has(section.type) && !(section.type === "CTA_BAND" && sections[index - 1] === hero),
  );
  return (
    <>
      <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: title, path })} />
      {form && hero && hero.type === "PAGE_HERO" ? (
        <OneCardFormPage
          form={form}
          zoneCode={zoneCode}
          hero={hero.config}
          others={others.length ? <D2SectionList sections={others} t={t} whatsappUrl={whatsappUrl} /> : null}
        />
      ) : (
        <D2SitePage t={t} sections={sections} lead={lead} whatsappUrl={whatsappUrl} />
      )}
    </>
  );
}
