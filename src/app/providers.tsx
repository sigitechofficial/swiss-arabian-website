"use client";

import type { ReactNode } from "react";
import { SignInIntentRunner } from "@/features/auth/components/SignInIntentRunner";
import { LazyMotion, MotionConfig } from "framer-motion";
import { AuthSessionProvider } from "@/providers/AuthSessionProvider";
import { LinkedCouponRunner } from "@/features/promotions/components/LinkedCouponRunner";
import { CartSessionProvider } from "@/providers/CartSessionProvider";
import { LocaleProvider } from "@/providers/LocaleProvider";
import { MarketProvider } from "@/providers/MarketProvider";
import { QueryProvider } from "@/providers/QueryProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { Toaster } from "@/components/ui/Toaster";
import { AccountDeletedNotice } from "@/features/account/components/AccountDeletedNotice";
import { CountryMarketPrompt } from "@/features/markets/components/CountryMarketPrompt";
import { StorefrontHostProvider } from "@/lib/storefront/StorefrontHostProvider";
import { MarketTimeZoneProvider } from "@/lib/storefront/MarketTimeZoneProvider";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { brandDisplayName } from "@/lib/brand";
import { loadMotionFeatures } from "@/lib/motion/motionReady";
import type { LocaleConfig, ShopLocale } from "@/lib/i18n/locales";
import type { MessageDictionary } from "@/lib/i18n/messages";
import { SiteIntegrationsProvider } from "@/lib/site/SiteIntegrationsProvider";
import type { SiteIntegrations } from "@/lib/site/siteIntegrations.types";
import { ensureBrowserRuntimeConfig, type BrowserRuntimeConfig } from "@/lib/config/runtime";

export function AppProviders({
  children,
  storefrontHost,
  locale,
  messages,
  localeConfig,
  integrations,
  marketTimeZone,
  runtimeConfig,
}: {
  children: ReactNode;
  /**
   * This environment's browser settings (the same as the head script's). Set before the
   * children render, for pages drawn in the browser where that script never ran.
   */
  runtimeConfig?: BrowserRuntimeConfig;
  /** Address the page was requested on (local brand aliases in development, e.g. sp.localhost). */
  storefrontHost: string | null;
  /** The `[locale]` route segment and its UI messages. */
  locale: ShopLocale;
  messages: MessageDictionary;
  /** The languages of the page's market (admin: Markets → languages). */
  localeConfig: LocaleConfig;
  /** What this address may load (ADR-005 phase E), read by the root layout. */
  integrations: SiteIntegrations;
  /** The page market's time zone, decided by the server: dates read the same on both renders. */
  marketTimeZone: string;
}) {
  // During render, not in an effect: the children's first API calls read it.
  ensureBrowserRuntimeConfig(runtimeConfig);
  return (
    <SiteIntegrationsProvider value={integrations}>
    <ShopLocaleProvider
      locale={locale}
      messages={messages}
      localeConfig={localeConfig}
      brandName={brandDisplayName(locale, storefrontHost)}
    >
    <StorefrontHostProvider host={storefrontHost}>
    <MarketTimeZoneProvider timeZone={marketTimeZone}>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          {/* Animation features load after the page, not with it; `strict`: only the light `m` (UAE-G377). */}
          <LazyMotion features={loadMotionFeatures} strict>
          <QueryProvider>
            <LocaleProvider locale={locale}>
              <MarketProvider>
                <AuthSessionProvider>
                  <CartSessionProvider>
                    {children}
                    <Toaster />
                    <CountryMarketPrompt />
                    <AccountDeletedNotice />
                    {/* Finishes what a guest asked for before signing in (D96). */}
                    <SignInIntentRunner />
                    {/* Puts the code of a shared discount link on the bag (UAE-G1652). */}
                    <LinkedCouponRunner />
                  </CartSessionProvider>
                </AuthSessionProvider>
              </MarketProvider>
            </LocaleProvider>
          </QueryProvider>
          </LazyMotion>
        </MotionConfig>
      </ThemeProvider>
    </MarketTimeZoneProvider>
    </StorefrontHostProvider>
    </ShopLocaleProvider>
    </SiteIntegrationsProvider>
  );
}
