import type { Metadata } from "next";
import { Suspense } from "react";
import { StopStockAlertView } from "@/features/journeys/components/StopStockAlertView";
import { routeTranslator } from "@/lib/i18n/routeLocale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await routeTranslator();
  return { title: t("stockAlertStopTitle"), robots: { index: false, follow: false } };
}

/** The "Stop alerts for this product" link of a back-in-stock email. */
export default async function StopStockAlertPage() {
  const { t } = await routeTranslator();
  return (
    // The server sends the page's heading while the view reads the link (UAE-G941: no h1 before).
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-16 text-center">
          <h1 className="text-2xl font-light">{t("stockAlertStopTitle")}</h1>
        </div>
      }
    >
      <StopStockAlertView />
    </Suspense>
  );
}
