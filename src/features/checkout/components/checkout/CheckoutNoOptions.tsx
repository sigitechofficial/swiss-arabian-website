"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { SupportContactLinks } from "@/features/support/components/SupportContactLinks";
import { useNoOptionsHelp } from "../../hooks/useNoOptionsHelp";
import { payMockNote } from "@/styles/checkoutChrome";

/**
 * What checkout says when the market offers no delivery or no payment option for this order
 * (UAE-G824): the fact, then a next step: the market's customer-care channels (WhatsApp, call,
 * email, UAE-G832) and its contact page, which every market has (/contact), and, in a market that
 * delivers to several countries, another country. Shown in place, never as a toast over the page.
 */
export function CheckoutNoOptions({
  message,
}: {
  /** The section's own sentence ("No shipping options are available right now."). */
  message: string;
}) {
  const t = useShopCopy();
  const { otherCountry, contact, contactHref } = useNoOptionsHelp();
  return (
    <div className={payMockNote} role="status">
      <p>{message}</p>
      {otherCountry ? <p>{t("checkout.noOptions.otherCountry")}</p> : null}
      <SupportContactLinks contact={contact} t={t} className="my-2 not-italic" />
      <p>
        <LocaleLink href={contactHref} className="underline underline-offset-2">
          {t("checkout.noOptions.contact")}
        </LocaleLink>
      </p>
    </div>
  );
}
