import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { readingFontStack } from "@/fonts/readingFont";
import { faqPageJsonLd, pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { D2Breadcrumb, D2SectionList } from "@/features/site-pages/design2/D2Sections";
import { D2FaqView } from "@/features/site-pages/design2/D2FaqView";
import { loadD2Page } from "@/features/site-pages/design2/loadD2Page";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { fetchSupportContact } from "@/features/support/api/supportContact.service";
import {
  loadMarketFixedPage,
  marketFixedPageMetadata,
} from "@/features/site-pages/marketFixedPage";
import { pickFaqPage } from "@/features/site-pages/utils/pickMarketPage";
import { sanitizePageHtml, withoutRepeatedTitle } from "@/lib/html/sanitizePageHtml";
import { MarketFaqView } from "@/features/faq/components/MarketFaqView";
import { faqSectionsFromHtml } from "@/features/faq/utils/faqSections";
import { getTranslator } from "@/lib/i18n/messages";
import { faqEntriesFromHtml } from "@/lib/seo/faqContent";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { CatalogJsonLd, FaqPageView, SitePageView } from "@brand-ui";

/**
 * The market's own FAQ from Pages & policies (imported from its store or
 * written in the admin). The built-in FAQ is only the fallback for a market
 * that has none: its answers are written for the UAE.
 */
const loadMarketFaq = () => loadMarketFixedPage("/faq", pickFaqPage);

export async function generateMetadata(): Promise<Metadata> {
  const { locale, page } = await loadMarketFaq();
  if (!page) {
    const t = await getTranslator(locale);
    return pageMetadata({
      path: "/faq",
      title: t("pages.faq.title"),
      description: t("pages.faq.description"),
    });
  }
  return marketFixedPageMetadata("/faq", locale, page);
}

export default async function FaqPage() {
  const { locale, page } = await loadMarketFaq();
  if (page) {
    // The same questions and answers the page shows (its cleaned HTML), as plain text.
    const body = sanitizePageHtml(page.bodyHtml, { demoteH1: true });
    const entries = faqEntriesFromHtml(body);
    // Read as topics and questions; a text that is not shaped as an FAQ is shown as it is.
    const content = faqSectionsFromHtml(withoutRepeatedTitle(body, page.title));
    // Website → Page designs: Design 2 when chosen and published, around the same questions.
    const { zoneCode } = await resolveRequestCatalogMarket();
    const design2 = content ? await loadD2Page("faq", locale, zoneCode) : null;
    const hero = design2?.find((section) => section.type === "PAGE_HERO");
    const t = await getTranslator(locale);
    return (
      <>
        <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: page.title, path: "/faq" })} />
        {entries.length ? <CatalogJsonLd data={faqPageJsonLd(entries)} /> : null}
        {content && design2 && hero && hero.type === "PAGE_HERO" ? (
          <div
            // The whole page in the reading font, Outfit (design2.css, d2-reading d2-reading-all).
            style={{ "--font-reading": readingFontStack } as CSSProperties}
            className="d2-reading d2-reading-all medium-only bg-d2-ivory text-body leading-6 text-d2-espresso"
          >
            <D2Breadcrumb
              small
              breadcrumb={{ homeLabel: t("home"), label: hero.config.title, ariaLabel: t("designPages.breadcrumb") }}
            />
            <D2FaqView
              title={hero.config.title}
              intro={hero.config.intro ?? ""}
              content={content}
              contact={zoneCode ? await fetchSupportContact(zoneCode, locale).catch(() => null) : null}
              storeHref="/store-locator"
            />
            <D2SectionList sections={design2.filter((section) => section !== hero)} t={t} whatsappUrl={null} />
          </div>
        ) : content ? (
          <MarketFaqView
            title={page.title}
            intro={(await getTranslator(locale))("pages.faq.description")}
            content={content}
          />
        ) : (
          <SitePageView page={page} locale={locale} />
        )}
      </>
    );
  }
  // The built-in FAQ shows an answer only once its question is opened, so it
  // carries no FAQPage data (Google requires the answers on the page).
  return (
    <>
      <CatalogJsonLd
        data={await pageBreadcrumbJsonLd(locale, { name: (await getTranslator(locale))("faqs"), path: "/faq" })}
      />
      <FaqPageView />
    </>
  );
}
