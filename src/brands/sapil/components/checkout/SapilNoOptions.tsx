"use client";

import type { ReactNode } from "react";
import { SupportContactLinks } from "@/features/support/components/SupportContactLinks";
import { useNoOptionsHelp } from "@/features/checkout/hooks/useNoOptionsHelp";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { SapilLink } from "../commerce/shared";

/**
 * Sapil's no-delivery / no-payment state (D143): the section's sentence, then the same next steps as
 * Swiss Arabian (`useNoOptionsHelp`): another country when the market ships to several, the market's
 * customer-care channels and its contact page. Shared wording, Sapil's look.
 */
export function SapilNoOptions({ message }: { message: ReactNode }) {
  const shop = useShopCopy();
  const { otherCountry, contact, contactHref } = useNoOptionsHelp();
  return (
    <div className="grid gap-[8px]">
      <p>{message}</p>
      {otherCountry ? <p>{shop("checkout.noOptions.otherCountry")}</p> : null}
      <SupportContactLinks contact={contact} t={shop} className="not-italic" />
      <p>
        <SapilLink href={contactHref} className="underline underline-offset-2">
          {shop("checkout.noOptions.contact")}
        </SapilLink>
      </p>
    </div>
  );
}
