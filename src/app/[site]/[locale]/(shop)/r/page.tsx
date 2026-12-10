import type { Metadata } from "next";
import { Suspense } from "react";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { EmailLinkRedirect } from "@brand-ui";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await routeTranslator();
  return { title: t("emailLinkOpening"), robots: { index: false, follow: false } };
}

/** A journey email's button (each brand draws its own "taking you there" page). */
export default async function EmailLinkPage() {
  const { t } = await routeTranslator();
  return (
    // The server sends the heading while the view reads the link (UAE-G941).
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[40vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-16 text-center">
          <h1 className="m-0 text-base font-normal">{t("emailLinkOpening")}</h1>
        </div>
      }
    >
      <EmailLinkRedirect />
    </Suspense>
  );
}
