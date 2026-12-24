import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { PoliciesHubPageView } from "@brand-ui";

/** /policies: the brand's policies hub (Sapil); a brand without one answers "not found". */
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await routeTranslator();
  return pageMetadata({
    path: "/policies",
    title: t("pages.policies.title"),
    description: t("pages.policies.description"),
  });
}

export default function PoliciesHubPage() {
  return <PoliciesHubPageView />;
}
