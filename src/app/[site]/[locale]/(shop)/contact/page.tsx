import type { Metadata } from "next";
import { pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { loadMarketFixedPage, marketFixedPageMetadata } from "@/features/site-pages/marketFixedPage";
import { pickContactPage } from "@/features/site-pages/utils/pickMarketPage";
import { fetchSupportContact } from "@/features/support/api/supportContact.service";
import { ContactPageView } from "@/features/support/components/ContactPageView";
import { D2ContactPage } from "@/features/site-pages/design2/D2ContactPage";
import { loadD2Page } from "@/features/site-pages/design2/loadD2Page";
import { getTranslator } from "@/lib/i18n/messages";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { CatalogJsonLd } from "@brand-ui";

/**
 * Contact (UAE-G832): one address in every market and language. The market's customer-care
 * channels (WhatsApp, call, email, hours) from its settings, then its own contact page from
 * Pages & policies when it publishes one (its /pages/contact… address redirects here). A market
 * with neither still gets a page with next steps, never a 404.
 */
const loadContactPage = () => loadMarketFixedPage("/contact", pickContactPage);

async function loadContact() {
  const { zoneCode } = await resolveRequestCatalogMarket();
  const [{ locale, page }, contact] = await Promise.all([
    loadContactPage(),
    // A failed read shows the page without the channels, never an error page.
    (async () => {
      const { locale: lang } = await resolveRequestCatalogMarket();
      return zoneCode ? fetchSupportContact(zoneCode, lang).catch(() => null) : null;
    })(),
  ]);
  return { locale, page, contact, zoneCode };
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
  const { locale, page, contact, zoneCode } = await loadContact();
  const t = await getTranslator(locale);
  // Website → Page designs: Design 2 when chosen and published, else Design 1.
  const design2 = await loadD2Page("contact", locale, zoneCode);
  return (
    <>
      <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: t("contact"), path: "/contact" })} />
      {design2 ? (
        <D2ContactPage t={t} sections={design2} contact={contact} bodyHtml={page?.bodyHtml} />
      ) : (
        <ContactPageView t={t} contact={contact} bodyHtml={page?.bodyHtml} />
      )}
    </>
  );
}
