import { FeaturePlaceholder } from "@/components/shared/FeaturePlaceholder";
import { routeTranslator } from "@/lib/i18n/routeLocale";

/**
 * Swiss Arabian's /our-story before the market publishes its story page (admin → Website →
 * pages). Async (a server component) so it reads the page's language on the server.
 */
export async function OurStoryFallbackView() {
  const { t } = await routeTranslator();
  return <FeaturePlaceholder title={t("pages.ourStory.title")} description={t("pages.ourStory.comingSoon")} />;
}
