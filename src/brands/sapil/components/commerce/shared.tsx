"use client";

import { Fragment, useCallback, type ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import type { MoneyParts } from "@/lib/format/money";
import type { SapilLinkProps } from "../../ui/shared";
import { formatSapilPrice, formatSapilPriceParts } from "../shared/money";

/** The kit's link slot, rendered as a locale-aware Next link. */
export function SapilLink({ href, ...rest }: SapilLinkProps) {
  return <LocaleLink href={href} {...rest} />;
}

/** A price in the page's language. `currency` null: not known, so the amount is shown without one (never in a default currency). */
export type SapilMoney = (amount: number | null | undefined, currency: string | null | undefined) => string;

/** Prices in the platform's one format (see `sapilMoneyOptions`), the currency's own decimals. Empty for a missing amount. */
export function useSapilMoney(): SapilMoney {
  const locale = useShopLocale();
  return useCallback<SapilMoney>(
    (amount, currency) => (amount == null ? "" : formatSapilPrice(amount, currency, locale)),
    [locale],
  );
}

/** A total split for the v9 grand-total row (currency and amount drawn apart). */
export function useSapilMoneyParts() {
  const locale = useShopLocale();
  return useCallback(
    (amount: number, currency: string | null | undefined): MoneyParts =>
      formatSapilPriceParts(amount, currency, locale) ?? { currency: currency ?? "", amount: "" },
    [locale],
  );
}

/**
 * Dates in the page's language (e.g. "13 November 2026"), in the market's
 * time zone (Dubai time for the UAE), so every page and device agrees.
 */
export function useSapilDate() {
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  return useCallback(
    (iso: string | null | undefined, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) => {
      if (!iso) return "";
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "";
      try {
        return date.toLocaleDateString(intlLocale(locale), { timeZone, ...options });
      } catch {
        return date.toDateString();
      }
    },
    [locale, timeZone],
  );
}

/**
 * A translated sentence with elements in it: `{terms}` placeholders in the
 * template are replaced by the given nodes ("Agree to our {terms}").
 */
export function richText(template: string, parts: Record<string, ReactNode>): ReactNode {
  const pieces = template.split(/\{(\w+)\}/g);
  return pieces.map((piece, index) =>
    index % 2 === 1 && piece in parts ? <Fragment key={index}>{parts[piece]}</Fragment> : piece,
  );
}

/** The bottle tint for a line until the API sends `tileColor` (feat/sapil-cms). */
/** The warm stone behind product pictures (owner 2026-12-30), as on the cards. */
export const DEFAULT_TILE = "var(--sapil-stone)";

/** A tile that is on its way: the shared shimmer in Sapil's sand. */
export function SapilSkeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`block rounded-sapil-sm loading-shape ${className}`} />;
}
