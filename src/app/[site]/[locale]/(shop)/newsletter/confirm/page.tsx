import type { Metadata } from "next";
import { Suspense } from "react";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { NewsletterLinkView } from "@brand-ui";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await routeTranslator();
  return {
    title: t("newsletterConfirmTitle"),
    robots: { index: false, follow: false },
  };
}

/** The confirm link of the newsletter confirmation email (UAE-G356; each brand draws its own page). */
export default function NewsletterConfirmPage() {
  return (
    <Suspense fallback={null}>
      <NewsletterLinkView kind="confirm" />
    </Suspense>
  );
}
