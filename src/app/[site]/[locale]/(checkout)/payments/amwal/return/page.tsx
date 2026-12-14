import { routeTranslator } from "@/lib/i18n/routeLocale";
import type { Translator } from "@/lib/i18n/messages";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AmwalReturnView, CheckoutSpinnerState, CheckoutStateShell } from "@brand-ui";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await routeTranslator();
  return {
    title: t("checkout.paymob.threeDs.title"),
    robots: { index: false, follow: false },
  };
}

/** Shown while the page loads, in the page's language (from `?lang=`). */
function AmwalReturnFallback({ t }: { t: Translator }) {
  return (
    <CheckoutStateShell current={t("checkout.state.payment")}>
      <CheckoutSpinnerState
        eyebrow={t("checkout.state.verificationPending")}
        title={t("checkout.state.pendingTitle")}
        body={t("checkout.state.dontClose")}
      />
    </CheckoutStateShell>
  );
}

/** Amwal hosted-payment-link browser return — path locked with BE: `/payments/amwal/return`. */
export default async function AmwalReturnPage() {
  const { t } = await routeTranslator();
  return (
    <Suspense fallback={<AmwalReturnFallback t={t} />}>
      <AmwalReturnView />
    </Suspense>
  );
}
