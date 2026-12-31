import type { Metadata } from "next";
import { pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { marketFixedPageMetadata } from "@/features/site-pages/marketFixedPage";
import { loadContact } from "@/features/support/loadContact";
import { getTranslator } from "@/lib/i18n/messages";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { CatalogJsonLd, ContactRouteView } from "@brand-ui";

/**
 * Contact (UAE-G832): one address in every market and language. The market's customer-care
 * channels (WhatsApp, call, email, hours) from its settings, then its own contact page from
 * Pages & policies when it publishes one (its /pages/contact… address redirects here). A market
 * with neither still gets a page with next steps, never a 404. The form staff put on that page stands here too.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { locale, page } = await loadContact();
  const t = await getTranslator(locale);
  // SEO settings and the page's own SEO title still win; the imported page title is not used
  // (an old store's page was titled "contact us page update").
  if (page) return marketFixedPageMetadata("/contact", locale, { ...page, title: t("contact") });
  return pageMetadata({ path: "/contact", title: t("contact"), description: t("support.intro") });
}

export default async function ContactPage() {
  const { locale, page, contact, zoneCode, form } = await loadContact();
  const t = await getTranslator(locale);
  return (
    <>
      <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: t("contact"), path: "/contact" })} />
      {/* Website → Page designs → Contact: the brand's view of the chosen design. */}
      <ContactRouteView t={t} locale={locale} zoneCode={zoneCode} contact={contact} bodyHtml={page?.bodyHtml} form={form} />
    </>
  );
}
