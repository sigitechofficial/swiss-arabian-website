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
    return (
      <>
        <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: page.title, path: "/our-story" })} />
        {story ? <StoryPageView title={page.title} content={story} /> : <SitePageView page={page} locale={locale} />}
      </>
    );
  }
  // The brand's own words until the market publishes its story (never another brand's history).
  return <OurStoryFallbackView />;
}
