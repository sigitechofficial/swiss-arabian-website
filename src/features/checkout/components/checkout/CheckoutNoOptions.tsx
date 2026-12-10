"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { useDestinationCountries } from "@/features/markets/hooks/useDestinationCountries";
import { payMockNote } from "@/styles/checkoutChrome";

/**
 * What checkout says when the market offers no delivery or no payment option for this order
 * (UAE-G824): the fact, then a next step: the market's own contact page (its published CONTACT
 * page, never an assumed path) and, in a market that delivers to several countries, another
 * country. Shown in place, never as a toast over the page.
 */
export function CheckoutNoOptions({
  message,
}: {
  /** The section's own sentence ("No shipping options are available right now."). */
  message: string;
}) {
  const t = useShopCopy();
  // A market that delivers to several countries: another country may have options.
  const otherCountry = (useDestinationCountries().destinations?.length ?? 0) > 1;
  const contact = usePolicyLinks().CONTACT ?? null;
  return (
    <div className={payMockNote} role="status">
      <p>{message}</p>
      {otherCountry ? <p>{t("checkout.noOptions.otherCountry")}</p> : null}
      <p>
        {contact ? (
          <LocaleLink href={contact} className="underline underline-offset-2">
            {t("checkout.noOptions.contact")}
          </LocaleLink>
        ) : (
          t("checkout.noOptions.later")
        )}
      </p>
    </div>
  );
}
