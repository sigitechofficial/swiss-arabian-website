"use client";

import { getBrand } from "@/lib/brand";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * "By continuing you agree to … Terms and Privacy Policy", with both named pages as links (the
 * brand's own pages; a new tab, so a half-filled form is not lost). One sentence with {terms}
 * and {privacy} placeholders, so each language keeps its word order (as Sapil's notice does).
 */
export function AuthTermsNotice() {
  const t = useShopCopy();
  const legal = getBrand().legal;
  const link = "font-medium text-sa-primary underline underline-offset-2 hover:text-terra";
  return (
    <p className="mt-4 text-center text-[11px] font-normal leading-relaxed text-sa-muted">
      <TextWithLinks
        text={t("auth.terms", linkSlots(["terms", "privacy"]))}
        links={{
          terms: (
            <LocaleLink href={legal.terms} target="_blank" className={link}>
              {t("checkout.legalTerms")}
            </LocaleLink>
          ),
          privacy: (
            <LocaleLink href={legal.privacy} target="_blank" className={link}>
              {t("checkout.legalPrivacy")}
            </LocaleLink>
          ),
        }}
      />
    </p>
  );
}
