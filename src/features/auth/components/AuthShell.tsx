"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { brandDisplayName } from "@/lib/brand";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";

import { AuthVisualPanel } from "./AuthVisualPanel";
import { safeReturnPath } from "../utils/safeReturnPath";

import { useStorefrontLogo } from "@/lib/storefront/StorefrontHostProvider";

type AuthShellProps = {
  heading: string;
  subtitle: string;
  /** A line under the subtitle about why the shopper is here (a promo code waiting, C74). */
  notice?: ReactNode;
  children: ReactNode;
};

/** Two-column auth layout matching the production storefront's `/login`,
 *  `/register` and `/forgot-password` pages — a rotating brand photo panel
 *  on desktop (`AuthVisualPanel`), collapsing to just the form on mobile. */
export function AuthShell({ heading, subtitle, notice, children }: AuthShellProps) {
  const logo = useStorefrontLogo();
  const t = useShopCopy();
  const locale = useShopLocale();
  return (
    <div className="flex min-h-dvh bg-page font-sans text-sa-primary">
      <AuthVisualPanel />
      <main className="flex min-h-dvh w-full flex-col items-center justify-center overflow-y-auto px-5 py-10 sm:px-12 sm:py-12 lg:w-1/2 lg:px-14 xl:px-20">
        <div className="w-full max-w-[26rem] sm:max-w-[28rem]">
          <AuthBack />
          <div className="flex w-full flex-col items-stretch">
            <div className="flex flex-col items-center gap-2 text-center">
              <LocaleLink className="relative block h-16 w-[150px] shrink-0" aria-label={t("auth.homeAria", { brand: locale === "en" ? logo.name : brandDisplayName(locale) })} href="/">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logo.src} alt="" className="h-full w-full object-contain dark:[filter:brightness(0)_invert(0.93)_sepia(0.12)]" />
              </LocaleLink>
            </div>
            <div className="mt-9 flex flex-col items-center gap-2 text-center">
              <h1 className="capitalize font-sans text-[clamp(1.25rem,2.6vw,1.5rem)] font-normal leading-[1.15] tracking-[-0.01em] text-sa-primary">
                {heading}
              </h1>
              <p className="max-w-sm text-label leading-normal text-sa-secondary">{subtitle}</p>
              {notice ? (
                <p className="mt-2 max-w-sm rounded-md border border-copper/40 px-3 py-2 text-label leading-normal" role="status">
                  {notice}
                </p>
              ) : null}
            </div>
            <div className="mt-9 w-full">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}

const backClass =
  "-ms-1 mb-2 inline-flex min-h-11 items-center gap-1.5 text-label font-medium text-[var(--ink)] no-underline hover:text-[var(--copper)] lg:hidden";

/**
 * "Back" on phones and tablets, where the brand photo column is hidden and the page was otherwise
 * left only by the logo (the owner, 2026-12-11). It returns to the page the shopper came from
 * (`?returnTo=`, only a path on this site), else the home page: not the browser's history, which
 * could leave the site (a shopper who arrived from a search engine or an email).
 */
function AuthBack() {
  const t = useShopCopy();
  const returnTo = safeReturnPath(useSearchParams().get("returnTo"), "");
  const chevron = (
    <svg viewBox="0 0 20 20" className="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M12.5 4.5 7 10l5.5 5.5" />
    </svg>
  );
  // returnTo is already the full address (market and language included).
  return returnTo ? (
    <Link href={returnTo} className={backClass}>
      {chevron}
      {t("checkout.frame.back")}
    </Link>
  ) : (
    <LocaleLink href="/" className={backClass}>
      {chevron}
      {t("checkout.frame.back")}
    </LocaleLink>
  );
}
