import type { Metadata } from "next";
import { getTranslator } from "@/lib/i18n/messages";
import { pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import {
  loadMarketFixedPage,
  marketFixedPageMetadata,
} from "@/features/site-pages/marketFixedPage";
import { pickStoryPage } from "@/features/site-pages/utils/pickMarketPage";
import { storySectionsFromHtml } from "@/features/site-pages/utils/storySections";
import { StoryPageView } from "@/features/site-pages/components/StoryPageView";
import { sanitizePageHtml, withoutRepeatedTitle } from "@/lib/html/sanitizePageHtml";
import { CatalogJsonLd, OurStoryFallbackView, SitePageView } from "@brand-ui";
import { D2StoryPage } from "@/features/site-pages/design2/D2StoryPage";
import { loadD2Page } from "@/features/site-pages/design2/loadD2Page";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";

const loadStory = () => loadMarketFixedPage("/our-story", pickStoryPage);

export async function generateMetadata(): Promise<Metadata> {
  const { locale, page } = await loadStory();
  if (page) return marketFixedPageMetadata("/our-story", locale, page);
  // No story page published for the market yet: kept out of search.
  return { title: (await getTranslator(locale))("pages.ourStory.title"), robots: { index: false, follow: true } };
}

export default async function OurStoryPage() {
  const { locale, page } = await loadStory();
  if (page) {
    // Read as a banner and chapters; a text not shaped that way is shown as it is.
    const story = storySectionsFromHtml(withoutRepeatedTitle(sanitizePageHtml(page.bodyHtml, { demoteH1: true }), page.title));
    // Website → Page designs: Design 2 when chosen and published, and only around a story it can
    // lay out in full (banner and chapters); otherwise Design 1, so no part of the story is lost.
    const { zoneCode } = await resolveRequestCatalogMarket();
    const design2 = story ? await loadD2Page("our-story", locale, zoneCode) : null;
    return (
      <>
        <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: page.title, path: "/our-story" })} />
        {story && design2 ? (
          <D2StoryPage t={await getTranslator(locale)} sections={design2} title={page.title} story={story} />
        ) : story ? (
          <StoryPageView title={page.title} content={story} />
        ) : (
          <SitePageView page={page} locale={locale} />
        )}
      </>
    );
  }
  // The brand's own words until the market publishes its story (never another brand's history).
  return <OurStoryFallbackView />;
}
