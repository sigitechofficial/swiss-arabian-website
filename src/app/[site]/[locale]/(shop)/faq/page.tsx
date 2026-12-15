import type { Metadata } from "next";
import { faqPageJsonLd, pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import {
  loadMarketFixedPage,
  marketFixedPageMetadata,
} from "@/features/site-pages/marketFixedPage";
import { pickFaqPage } from "@/features/site-pages/utils/pickMarketPage";
import { sanitizePageHtml, withoutRepeatedTitle } from "@/lib/html/sanitizePageHtml";
import { MarketFaqView } from "@/features/faq/components/MarketFaqView";
import { faqSectionsFromHtml } from "@/features/faq/utils/faqSections";
import { getTranslator } from "@/lib/i18n/messages";
import { brandDisplayName } from "@/lib/brand";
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
      description: t("pages.faq.description", { brand: brandDisplayName(locale) }),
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
    return (
      <>
        <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: page.title, path: "/faq" })} />
        {entries.length ? <CatalogJsonLd data={faqPageJsonLd(entries)} /> : null}
        {content ? (
          <MarketFaqView
            title={page.title}
            intro={(await getTranslator(locale))("pages.faq.description", { brand: brandDisplayName(locale) })}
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
