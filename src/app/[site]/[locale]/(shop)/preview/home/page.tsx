import type { Metadata } from "next";
import { CmsPreviewHomeView } from "@brand-ui";
import { getTranslator } from "@/lib/i18n/messages";
import { routeLocale } from "@/lib/i18n/routeLocale";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslator(await routeLocale());
  return {
    title: t("pages.homePreview.title"),
    robots: { index: false, follow: false, nocache: true },
  };
}

export default function PreviewHomePage() {
  return <CmsPreviewHomeView />;
}
