import type { Metadata } from "next";
import { pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { loadMarketFixedPage, marketFixedPageMetadata } from "@/features/site-pages/marketFixedPage";
import { pickContactPage } from "@/features/site-pages/utils/pickMarketPage";
import { fetchSupportContact } from "@/features/support/api/supportContact.service";
import { SupportContactLinks } from "@/features/support/components/SupportContactLinks";
import { getTranslator } from "@/lib/i18n/messages";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { pageContainer } from "@/styles/siteChrome";
import { CatalogJsonLd, SitePageView } from "@brand-ui";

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
  return { locale, page, contact };
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, page } = await loadContact();
  if (page) return marketFixedPageMetadata("/contact", locale, page);
  const t = await getTranslator(locale);
  return pageMetadata({ path: "/contact", title: t("support.title"), description: t("support.intro") });
}

export default async function ContactPage() {
  const { locale, page, contact } = await loadContact();
  const t = await getTranslator(locale);
  const channels = (
    <section className={`${pageContainer} pt-8 pb-2`} aria-labelledby="support-channels">
      <h2 id="support-channels" className="m-0 mb-3 text-[1.1rem] font-semibold">
        {t("support.channels")}
      </h2>
      {contact ? (
        <SupportContactLinks contact={contact} t={t} />
      ) : (
        <p className="m-0 text-[0.95rem] text-[var(--ink-2,#5b5148)]">
          {t("support.none")}{" "}
          <LocaleLink href="/track" className="underline underline-offset-2">
            {t("support.trackOrder")}
          </LocaleLink>{" "}
          ·{" "}
          <LocaleLink href="/faq" className="underline underline-offset-2">
            {t("support.faq")}
          </LocaleLink>
        </p>
      )}
    </section>
  );
  if (page) {
    return (
      <>
        <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: page.title, path: "/contact" })} />
        {channels}
        <SitePageView page={page} locale={locale} />
      </>
    );
  }
  return (
    <>
      <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: t("support.title"), path: "/contact" })} />
      <div className={`${pageContainer} pt-10`}>
        <h1 className="m-0 text-[1.6rem] font-medium">{t("support.title")}</h1>
        <p className="mt-2 mb-0 text-[1rem] text-[var(--ink-2,#5b5148)]">{t("support.intro")}</p>
      </div>
      {channels}
    </>
  );
}
