"use client";

import type { ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { cbox, cboxGrid, cboxHead, fldFull } from "@/styles/checkoutChrome";
import { useCheckoutSignIn } from "../../hooks/useCheckoutSignIn";
import { FieldErrorText, fieldErrorProps, useFieldErrorMap } from "./FieldErrors";

/**
 * Checkout's first step: how we reach the shopper (owner, 2026-12-22: the email "separated like
 * this", a Contact card above Delivery, as on the Shopify checkout). The email, and for a guest the
 * way to sign in for saved details and rewards (D97). Delivery then holds only the address. Sapil
 * has its own Contact fieldset (`ContactFieldset`).
 */
export function CheckoutContact({
  email,
  onEmail,
  beforeFields,
}: {
  email: string;
  onEmail: (value: string) => void;
  /** Shown above the email (the test site's "Fill test data" box). */
  beforeFields?: ReactNode;
}) {
  const t = useShopCopy();
  const signIn = useCheckoutSignIn();
  // Place order found it incomplete: the text under it, tied to the field (UAE-G883).
  const errorsByName = useFieldErrorMap();
  return (
    <section className={cbox} aria-labelledby="checkout-contact-title">
      <header className={`${cboxHead} flex-wrap justify-between gap-y-1`}>
        <h2 id="checkout-contact-title">{t("checkout.contact")}</h2>
        {signIn.show ? (
          <p className="m-0 text-body-sm text-[var(--brand-muted)]" data-checkout-sign-in>
            {t("checkout.haveAccount")}{" "}
            {/* "Sign in" never splits over two lines; the sentence may wrap before it (owner, 2026-12-19). */}
            <LocaleLink href={signIn.href} className="whitespace-nowrap font-semibold text-brand-ink underline underline-offset-2">
              {t("checkout.signIn")}
            </LocaleLink>
          </p>
        ) : null}
      </header>
      <div className={cboxGrid}>
        {beforeFields}
        <label className={fldFull}>
          <span>{t("account.email")}</span>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => onEmail(event.target.value)}
            {...fieldErrorProps(errorsByName, "email")}
          />
          <FieldErrorText name="email" />
        </label>
      </div>
    </section>
  );
}
