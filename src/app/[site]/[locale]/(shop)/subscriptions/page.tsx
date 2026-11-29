import { pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { getSubscriptionSettings } from "@/features/subscriptions/api/subscription.api";
import { getTranslator } from "@/lib/i18n/messages";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { CatalogJsonLd, SubscriptionsPageView } from "@brand-ui";
import { requireBrandFeature } from "@/lib/brand/featureGate";

/**
 * The breadcrumb's page name: the market's programme name (admin setting, in
 * the page's language), else the neutral "Subscription" wording. No
 * breadcrumb when the market does not sell subscriptions or its settings
 * cannot be read (the page itself then shows that state).
 */
async function breadcrumbName(zoneCode: string, locale: string): Promise<string | null> {
  if (!zoneCode) return null;
  const settings = await getSubscriptionSettings(zoneCode, locale).catch((error: unknown) => {
    console.warn("[subscriptions] settings unavailable for the breadcrumb", error);
    return null;
  });
  if (!settings?.enabled) return null;
  const t = await getTranslator(locale);
  return settings.programName?.trim() || t("subs.program.neutral");
}

export default async function SubscriptionsPage() {
  requireBrandFeature("subscriptions");
  const { locale, zoneCode } = await resolveRequestCatalogMarket();
  const name = await breadcrumbName(zoneCode, locale);
  return (
    <>
      {name ? <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name, path: "/subscriptions" })} /> : null}
      <SubscriptionsPageView />
    </>
  );
}
