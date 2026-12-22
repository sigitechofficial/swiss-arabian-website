"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { localeFromPathname } from "./localePath";
import { setPageTranslator } from "./pageTranslator";
import { setActiveLocaleConfig } from "./activeLocaleConfig";
import { fallbackLocaleConfig, type LocaleConfig, type ShopLocale } from "./locales";
import { brandDisplayName } from "@/lib/brand";
import {
  createTranslator,
  englishTranslator,
  hasOwnText,
  type MessageDictionary,
  type MessageKey,
  type Translator,
} from "./messages";

type ShopLocaleContextValue = {
  locale: ShopLocale;
  t: Translator;
  /** Whether the page's language has its own text for a key (not English awaiting translation). */
  hasOwn: (key: MessageKey) => boolean;
  localeConfig: LocaleConfig;
};

const ShopLocaleContext = createContext<ShopLocaleContextValue | null>(null);

/**
 * The page's language and its messages, from the `[locale]` route (server), and
 * the languages of the page's market (admin: Markets → languages).
 * Client components read them with `useShopCopy()` / `useShopLocale()` /
 * `useLocaleConfig()`.
 */
export function ShopLocaleProvider({
  locale,
  messages,
  localeConfig,
  brandName,
  children,
}: {
  locale: ShopLocale;
  messages: MessageDictionary;
  /** The page market's languages; the build fallback only where no market is known (tests). */
  localeConfig?: LocaleConfig;
  /**
   * UAE-G1265: the shop's brand name in this language, for `{brand}` in messages: from the request
   * address, so the server render and the browser say the same. Without it, the browser's address.
   */
  brandName?: string;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({
      locale,
      t: createTranslator(locale, messages, brandName ?? brandDisplayName(locale)),
      hasOwn: (key: MessageKey) => hasOwnText(locale, messages, key),
      localeConfig: localeConfig ?? fallbackLocaleConfig(),
    }),
    [locale, messages, localeConfig, brandName],
  );
  // Browser code outside render (event handlers) reads the market languages too.
  setActiveLocaleConfig(value.localeConfig);
  // Error toasts and background bag sync speak the page's language too.
  useEffect(() => setPageTranslator(value.t), [value.t]);
  return <ShopLocaleContext.Provider value={value}>{children}</ShopLocaleContext.Provider>;
}

/** The page's locale (route param); the address's language outside the provider. */
export function useShopLocale(): ShopLocale {
  const context = useContext(ShopLocaleContext);
  const pathname = usePathname() || "/";
  return context?.locale ?? localeFromPathname(pathname, fallbackLocaleConfig());
}

/** The languages of the page's market, its default (unprefixed) first. */
export function useLocaleConfig(): LocaleConfig {
  return useContext(ShopLocaleContext)?.localeConfig ?? fallbackLocaleConfig();
}

/** Whether the page's language has its own text for a key (English outside the provider: always). */
export function useShopHasOwnText(): (key: MessageKey) => boolean {
  return useContext(ShopLocaleContext)?.hasOwn ?? alwaysOwn;
}

const alwaysOwn = () => true;

/** `t(key, values?)` in the page's language (English outside the provider). */
export function useShopTranslator(): Translator {
  return useContext(ShopLocaleContext)?.t ?? englishTranslator;
}
