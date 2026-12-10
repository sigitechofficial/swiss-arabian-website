"use client";

import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * "By continuing you agree to … Terms and Privacy Policy", with both named pages as links (the
 * market's published policies, UAE-G457; a new tab, so a half-filled form is not lost). A policy
 * the market does not publish is named without a link. One sentence with {terms}
 * and {privacy} placeholders, so each language keeps its word order (as Sapil's notice does).
 */
export function AuthTermsNotice() {
  const t = useShopCopy();
  const policies = usePolicyLinks();
  const link = "font-medium text-sa-primary underline underline-offset-2 hover:text-terra";
  return (
    <p className="mt-4 text-center text-caption font-normal leading-relaxed text-sa-muted">
      <TextWithLinks
        text={t("auth.terms", linkSlots(["terms", "privacy"]))}
        links={{
          terms: policies.TERMS ? (
            <LocaleLink href={policies.TERMS} target="_blank" className={link}>
              {t("checkout.legalTerms")}
            </LocaleLink>
          ) : (
            t("checkout.legalTerms")
          ),
          privacy: policies.PRIVACY ? (
            <LocaleLink href={policies.PRIVACY} target="_blank" className={link}>
              {t("checkout.legalPrivacy")}
            </LocaleLink>
          ) : (
            t("checkout.legalPrivacy")
          ),
        }}
      />
    </p>
  );
}
