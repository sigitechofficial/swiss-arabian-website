import type { Metadata } from "next";
import { pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { loadMarketFixedPage, marketFixedPageMetadata } from "@/features/site-pages/marketFixedPage";
import { pickContactPage } from "@/features/site-pages/utils/pickMarketPage";
import { fetchSupportContact } from "@/features/support/api/supportContact.service";
import { fetchWebsiteForm } from "@/features/website-forms/api/websiteForm.service";
import { getTranslator } from "@/lib/i18n/messages";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { CatalogJsonLd, ContactRouteView } from "@brand-ui";

/**
 * Contact (UAE-G832): one address in every market and language. The market's customer-care
 * channels (WhatsApp, call, email, hours) from its settings, then its own contact page from
 * Pages & policies when it publishes one (its /pages/contact… address redirects here). A market
 * with neither still gets a page with next steps, never a 404.
 */
const loadContactPage = () => loadMarketFixedPage("/contact", pickContactPage);

async function loadContact() {
  const { zoneCode } = await resolveRequestCatalogMarket();
  const [{ locale, page }, contact, form] = await Promise.all([
    loadContactPage(),
    // A failed read shows the page without the channels, never an error page.
    (async () => {
      const { locale: lang } = await resolveRequestCatalogMarket();
      return zoneCode ? fetchSupportContact(zoneCode, lang).catch(() => null) : null;
    })(),
    // The "Contact us" form while staff have it on (Website → Forms); a failed read shows the page without it.
    (async () => {
      const { locale: lang } = await resolveRequestCatalogMarket();
      return zoneCode ? fetchWebsiteForm("contact", zoneCode, lang).catch(() => null) : null;
    })(),
  ]);
  return { locale, page, contact, form, zoneCode };
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, page } = await loadContact();
  const t = await getTranslator(locale);
  // SEO settings and the page's own SEO title still win; the imported page title is not used
  // (an old store's page was titled "contact us page update").
  if (page) return marketFixedPageMetadata("/contact", locale, { ...page, title: t("contact") });
  return pageMetadata({ path: "/contact", title: t("contact"), description: t("support.intro") });
}

export default async function ContactPage() {
  const { locale, page, contact, form, zoneCode } = await loadContact();
  const t = await getTranslator(locale);
  return (
    <>
      <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: t("contact"), path: "/contact" })} />
      {/* Website → Page designs → Contact: the brand's view of the chosen design. */}
      <ContactRouteView t={t} locale={locale} zoneCode={zoneCode} contact={contact} bodyHtml={page?.bodyHtml} form={form} />
    </>
  );
}
