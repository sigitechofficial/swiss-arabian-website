import type { Metadata } from "next";
import { Suspense } from "react";
import { StopSearchAlertView } from "@/features/journeys/components/StopSearchAlertView";
import { routeTranslator } from "@/lib/i18n/routeLocale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await routeTranslator();
  return { title: t("searchAlertStopTitle"), robots: { index: false, follow: false } };
}

/** The stop link of a "we have it" email (SEARCH-MKT). */
export default async function StopSearchAlertPage() {
  const { t } = await routeTranslator();
  return (
    // The server sends the page's heading while the view reads the link.
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-16 text-center">
          <h1 className="text-2xl font-light">{t("searchAlertStopTitle")}</h1>
        </div>
      }
    >
      <StopSearchAlertView />
    </Suspense>
  );
}
