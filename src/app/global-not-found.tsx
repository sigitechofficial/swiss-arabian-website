import type { Metadata } from "next";
import { headers } from "next/headers";
import { AnalyticsScripts } from "@/components/layout/AnalyticsScripts";
import { NotFoundMarker } from "@/components/layout/NotFoundMarker";
import { getBrandConfig, localized } from "@/lib/brand";
import { loadRequestBrandIdentity } from "@/lib/seo/catalogPage";
import { SHOP_LOCALE_HEADER, SHOP_LOCALES_HEADER } from "@/lib/i18n/localeRouting";
import { dir, localeConfigFromMarket, localeScript, toLocale } from "@/lib/i18n/locales";
import { getTranslator, loadClientMessages } from "@/lib/i18n/messages";
import { BrandHead } from "@brand-ui";
import { NotFoundView, StorefrontShell } from "@brand-ui/client";
import { AppProviders } from "./providers";
import { ServerInlineScript } from "@/components/layout/ServerInlineScript";
import { readRegisteredServerHost, resolveStorefrontHost } from "@/lib/api/storefrontHost";
import { browserRuntimeConfig, runtimeConfigScript } from "@/lib/config/runtime";
import { resolveCatalogMarketFor } from "@/lib/seo/serverMarket";
import { loadSiteIntegrations } from "@/lib/site/siteIntegrations";
import { fetchNavigation } from "@/features/navigation/api/navigation.service";
import { NavigationProvider } from "@/features/navigation/NavigationProvider";
import { NO_MARKET_TIME_ZONE } from "@/lib/storefront/marketTimeZone";
import "@brand-styles";

/**
 * Server-rendered 404 for addresses no route matches (`experimental.globalNotFound`).
 *
 * The root layout lives under `[locale]`, so Next.js cannot compose a 404 from
 * it for an unmatched URL (it sends its bare error document; the shop's 404
 * only appeared after hydration). This page is a full document instead: the
 * brand's chrome and 404 view, in the address's language (the proxy passes it
 * in a request header), with a real 404 status.
 *
 * `notFound()` inside a page (unknown product, collection …) still renders
 * `[locale]/not-found.tsx` (404 status; drawn on the client).
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = toLocale((await headers()).get(SHOP_LOCALE_HEADER));
  // Outside the `[site]` tree: the address the request came to names the brand.
  const host = await readRegisteredServerHost();
  const t = await getTranslator(locale, host);
  // Same site name and icon as every other page (SEO Management → Brand identity).
  const brand = await loadRequestBrandIdentity(locale).catch(() => null);
  const config = getBrandConfig(host);
  const siteName = brand?.name || localized(config.siteName, locale, config.defaultLocale);
  return {
    title: `${t("notFound.title")} – ${siteName}`,
    icons: {
      icon: brand?.favicon || config.icons.favicon,
      apple: brand?.favicon || config.icons.appleTouchIcon,
    },
    robots: { index: false, follow: false },
  };
}

export default async function GlobalNotFound() {
  const requestHeaders = await headers();
  const locale = toLocale(requestHeaders.get(SHOP_LOCALE_HEADER));
  // The market's languages, set by the proxy (default first).
  const localeConfig = localeConfigFromMarket(
    (requestHeaders.get(SHOP_LOCALES_HEADER) ?? "").split(","),
  );
  const [messages, registeredHost, siteHost, catalogMarket] = await Promise.all([
    loadClientMessages(locale),
    resolveStorefrontHost(),
    readRegisteredServerHost(),
    resolveCatalogMarketFor(locale),
  ]);
  // The address's analytics still count a missing page (ADR-005 phase E).
  const integrations = await loadSiteIntegrations(registeredHost);
  // The address's own menus, as on every other page (the layout loads them the same way). Without
  // them the header and footer asked the API with no shop host and showed another brand's menus,
  // markets and links. A failed read still draws the 404: the shell then loads them itself.
  const navigation = catalogMarket.zoneCode
    ? await fetchNavigation(catalogMarket.zoneCode, locale)
        .then((payload) => ({ zoneCode: catalogMarket.zoneCode, language: locale, payload }))
        .catch(() => null)
    : null;
  return (
    <html lang={locale} dir={dir(locale)} data-script={localeScript(locale) ?? undefined} className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* This environment's settings for the browser (src/lib/config/runtime.ts), as in the layout:
            locally they say which shop the address is, so the browser's API calls name it. */}
        <ServerInlineScript html={runtimeConfigScript()} />
        <BrandHead />
      </head>
      <body className="flex min-h-dvh flex-col">
        <AnalyticsScripts ids={integrations.analytics} />
        <AppProviders
          // The shop this address is (null only when the address is not a known shop).
          storefrontHost={siteHost ?? registeredHost}
          locale={locale}
          messages={messages}
          localeConfig={localeConfig}
          integrations={integrations}
          // The page shows no dates: the neutral clock, not another market's.
          marketTimeZone={NO_MARKET_TIME_ZONE}
          runtimeConfig={browserRuntimeConfig()}
        >
          <NavigationProvider value={navigation}>
            <StorefrontShell>
              <NotFoundMarker />
              <NotFoundView />
            </StorefrontShell>
          </NavigationProvider>
        </AppProviders>
      </body>
    </html>
  );
}
