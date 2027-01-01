import type { Metadata } from "next";
import { routeLocale, routeTranslator } from "@/lib/i18n/routeLocale";
import { PaymentsPageView } from "@brand-ui";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { temporaryPageRedirect } from "@/lib/i18n/pageRedirect";
import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await routeTranslator();
  return { title: t("pages.title.payments") };
}

export default async function AccountPaymentsPage() {
  // Switched off (brand features): the dashboard, where the proxy already sends this address.
  if (!brandFeatureEnabled("accountPayments")) {
    await temporaryPageRedirect("/account", await routeLocale(), await serverLocaleConfig());
  }
  return <PaymentsPageView />;
}
