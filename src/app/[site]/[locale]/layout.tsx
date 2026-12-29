import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { ServerInlineScript } from "@/components/layout/ServerInlineScript";
import { InsiderScripts } from "@/components/layout/InsiderScripts";
import { AnalyticsScripts } from "@/components/layout/AnalyticsScripts";
import { ConsentBanner } from "@/components/layout/ConsentBanner";
import { CONSENT_STORAGE_KEY, CONSENT_VERSION } from "@/lib/consent/consent";
import {
  insiderPageContext,
  type InsiderPageContext,
} from "@/lib/insiderPageContext";
import { JourneyEventsPoller } from "@/components/layout/JourneyEventsPoller";
import { AssistantHost } from "@/components/layout/AssistantHost";
import { OnsiteMessageHost } from "@/components/layout/OnsiteMessageHost";
import { PlatformTracker } from "@/components/layout/PlatformTracker";
import { WebVitalsTracker } from "@/components/layout/WebVitalsTracker";
import { paymentReturnScript } from "@/features/checkout/utils/paymentReturn";
import { NavigationProgress } from "@/components/layout/NavigationProgress";
import { getBrand } from "@/lib/brand";
import { loadRequestBrandIdentity } from "@/lib/seo/catalogPage";
import {
  loadServerMarkets,
  resolveCatalogMarketFor,
} from "@/lib/seo/serverMarket";
import { ServerMarketsProvider } from "@/features/markets/ServerMarketsProvider";
import { requestSiteBase } from "@/lib/seo/requestOrigin";
import { currentSiteHost } from "@/lib/site/currentSite";
import { loadSiteIntegrations } from "@/lib/site/siteIntegrations";
import { resolveStorefrontHost } from "@/lib/api/storefrontHost";
import { parseSiteKey } from "@/lib/site/siteKey";
import {
  browserRuntimeConfig,
  runtimeConfigScript,
  seoIndexingEnabled,
} from "@/lib/config/runtime";
import {
  dir,
  isLocale,
  localeScript,
  servesLocale,
  type LocaleConfig,
} from "@/lib/i18n/locales";
import {
  marketLocaleConfig,
  serverLocaleConfig,
} from "@/lib/i18n/serverLocaleConfig";
import { loadClientMessages } from "@/lib/i18n/messages";
import { BrandHead } from "@brand-ui";
import { AppProviders } from "@/app/providers";
import { fetchNavigation } from "@/features/navigation/api/navigation.service";
import { NavigationProvider } from "@/features/navigation/NavigationProvider";
import { marketTimeZone } from "@/lib/storefront/marketTimeZone";
import { sessionCookieNamesForHost } from "@/lib/auth/sessionCookies";
import { sessionHintScript } from "@/lib/auth/sessionHint";
import "@/lib/site/siteParam";
import "@brand-styles";
import { AdPixels } from "@/components/layout/AdPixels";

/**
 * The website address this page tree is for (`[site]`), e.g. for local brand
 * aliases (sp.localhost → Sapil). A root param: reading it keeps pages static.
 */
async function siteHost(): Promise<string | null> {
  return currentSiteHost();
}

/**
 * Prerendered pages refresh at least hourly (brand identity, page SEO);
 * catalog pages set a shorter time themselves.
 */
export const revalidate = 3600;

/**
 * Nothing is rendered at build time: a brand's image has no environment (it is
 * promoted unchanged from staging to production, deployment plan W4). Each
 * address renders on its first visit, in the environment it runs in, and is
 * cached in the shared page cache (ISR); a deployment warms it up.
 */
export function generateStaticParams(): Array<{
  site: string;
  locale: string;
}> {
  return [];
}

/**
 * metadataBase = the storefront's domain (plus `/~KWT` for a market the shared
 * address serves: Next joins its path), so canonical, hreflang and og:url are
 * absolute addresses of this market's pages (Google ignores relative hreflang).
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const origin = await requestSiteBase();
  const localeConfig = await serverLocaleConfig();
  // Site name in the page's language and the storefront's market (SEO Management → Brand identity).
  const brand = await loadRequestBrandIdentity(
    servesLocale(localeConfig, locale) ? locale : localeConfig.defaultLocale,
  );
  const site = getBrand(await siteHost());
  return {
    ...(origin ? { metadataBase: new URL(origin) } : {}),
    // "ZAHRA – Swiss Arabian UAE": same pattern as the Shopify stores (market's site name).
    title: { default: brand.name, template: `%s – ${brand.name}` },
    ...(brand.description ? { description: brand.description } : {}),
    // The market's icon (SEO Management), else the brand's own (src/lib/brand).
    icons: {
      icon: brand.favicon || site.icons.favicon,
      apple: brand.favicon || site.icons.appleTouchIcon,
    },
    // The brand's web app manifest (name, colours, icons): src/app/[site]/manifest.webmanifest.
    manifest: "/manifest.webmanifest",
    robots: seoIndexingEnabled()
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

/**
 * Phones draw the page under the notch and the home bar, so the safe-area paddings (bottom bars,
 * sheets, the page gutter) take effect, and the browser bar takes the brand's colour (UAE-G879).
 */
export async function generateViewport(): Promise<Viewport> {
  const site = getBrand(await siteHost());
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: site.appColors.theme,
  };
}

const themeInitScript = `(function(){try{var t=localStorage.getItem('sa-color-mode');if(t!=='dark'&&t!=='light')t='light';if(t==='dark')document.documentElement.classList.add('dark');else document.documentElement.classList.remove('dark');}catch(e){}})();`;

/**
 * Partner Web SDK: user → currency → language, then the real page type, then one init.
 * type:cart is the cart page type, so it is pushed only on /cart — once.
 */
const insiderQueueBootScriptTemplate = `(function(){try{window.__SA_INSIDER_ON__=true;var CTX=window.__SA_INSIDER_CONTEXT__||{language:"",currency:null};window.InsiderQueue=window.InsiderQueue||[];if(!window.InsiderQueue.__saLogged){var rawPush=window.InsiderQueue.push.bind(window.InsiderQueue);window.InsiderQueue.push=function(){for(var i=0;i<arguments.length;i++){var row=arguments[i]||{};console.log("[Insider]",row.type,row.value!==undefined?row.value:"");}return rawPush.apply(window.InsiderQueue,arguments);};window.InsiderQueue.__saLogged=true;}function uuid(){var id=null;try{id=localStorage.getItem("sa_insider_uuid");}catch(e){}if(id)return id;id=(window.crypto&&window.crypto.randomUUID)?window.crypto.randomUUID():("anon-"+Date.now());try{localStorage.setItem("sa_insider_uuid",id);}catch(e){}return id;}function cart(){var items=[],total=0,currency=CTX.currency;try{var raw=localStorage.getItem("sa-cart-v2");if(raw){var parsed=JSON.parse(raw);var lines=(parsed&&parsed.state&&parsed.state.lines)||[];for(var i=0;i<lines.length;i++){var L=lines[i]||{};var q=Number(L.quantity);if(!isFinite(q)||q<1)q=1;var price=Number(L.unitPrice);if(!isFinite(price))price=0;total+=price*q;if(L.currency)currency=String(L.currency);var item={id:L.variantId||L.sku||String(i),name:L.title||"",taxonomy:L.category?[L.category]:["Shop"],unit_price:price,unit_sale_price:price,quantity:q,url:(location.origin||"")+"/products/"+encodeURIComponent(L.slug||""),product_image_url:L.imageUrl||"",stock:L.isSellable===false?0:1,color:""};if(L.sizeLabel)item.size=L.sizeLabel;if(L.productId||L.variantId)item.groupcode=L.productId||L.variantId;items.push(item);}}}catch(e){}return{total:total,items:items,currency:currency};}function ctx(skipCart){var c=cart();var items=c.items;var tot=c.total;var ship=0;var u={uuid:uuid(),gdpr_optin:true};try{var ur=localStorage.getItem("sa_insider_user");if(ur){var parsed=JSON.parse(ur);if(parsed&&typeof parsed==="object"&&parsed.uuid){if(typeof parsed.gdpr_optin!=="boolean")parsed.gdpr_optin=true;u=parsed;}}}catch(e){}if(CTX.language)u.language=CTX.language;window.InsiderQueue.push({type:"user",value:u});if(c.currency)window.InsiderQueue.push({type:"currency",value:c.currency});if(CTX.language)window.InsiderQueue.push({type:"language",value:CTX.language});if(!skipCart)window.InsiderQueue.push({type:"cart",value:{total:tot+ship,shipping_cost:ship,items:items}});window.__SA_INSIDER_HEAD_CONTEXT__=true;}var p=location.pathname||"/";var s=p.split("/").filter(Boolean);if(s[0]&&s[0].charAt(0)==="~")s.shift();if(__SA_LOCALE_PREFIXES__.indexOf(s[0])>=0)s.shift();function hasTok(){try{return document.cookie.split(";").some(function(c){return c.trim()===__SA_SIGNED_IN_COOKIE__+"=1";});}catch(e){return false;}}function identified(){try{var ur=localStorage.getItem("sa_insider_user");if(!ur)return false;var parsed=JSON.parse(ur);return !!(parsed&&parsed.uuid&&(parsed.email||parsed.phone_number));}catch(e){return false;}}function endPage(){if(hasTok()&&!identified()){window.__SA_INSIDER_WAIT_AUTH__=true;return;}window.InsiderQueue.push({type:"init"});window.__SA_INSIDER_HEAD_PATH__=p;}var pdp=s.length===2&&s[0]==="products";var listing=s[0]==="search"||s[0]==="collections"||(s[0]==="products"&&s.length===1);ctx(!(s.length===1&&s[0]==="cart"));if(pdp){if(hasTok())window.__SA_INSIDER_WAIT_AUTH__=true;window.InsiderQueue.push({type:"init"});window.__SA_INSIDER_HEAD_PATH__=p;return;}if(p.indexOf("/order-confirmation")>=0||p.indexOf("/checkout/payment/success")>=0){window.InsiderQueue.push({type:"other",value:{name:"Order confirmation"}});endPage();return;}if(s.length===1&&s[0]==="cart"){endPage();return;}var t="other";if(p==="/"||p==="")t="home";else if(s[0]==="products"||s[0]==="search"||s[0]==="collections")t="category";if(t==="home")window.InsiderQueue.push({type:"home"});else if(t==="category"){var crumb=["Shop"];if(s[0]==="search")crumb=["Search"];else if(s[0]==="collections")crumb=s[1]?["Collections",decodeURIComponent(s[1])]:["Collections"];window.InsiderQueue.push({type:"category",value:{breadcrumb:crumb}});}else{var n=s[0]||"Page";if(n==="checkout")n="Checkout";window.InsiderQueue.push({type:"other",value:{name:n}});}endPage();}catch(e){}})();`;

/**
 * The boot script for a market: its language prefixes in addresses (`/ar/...`,
 * every language but its default) are stripped before reading the page type. A
 * signed-in shopper is known by the readable companion of the httpOnly session cookie
 * (src/lib/auth/sessionCookies.ts): the tokens are never readable by a script (UAE-G369).
 */
function insiderQueueBootBody(
  localeConfig: LocaleConfig,
  signedInCookie: string,
): string {
  return (
    insiderQueueBootScriptTemplate
      .replace("__SA_SIGNED_IN_COOKIE__", JSON.stringify(signedInCookie))
      .replace(
        "__SA_LOCALE_PREFIXES__",
        JSON.stringify(
          localeConfig.locales.filter(
            (code) => code !== localeConfig.defaultLocale,
          ),
        ),
      )
      // The template is an immediately-run function; keep only its body to run on demand.
      .replace(/^\(function\(\)\{/, "")
      .replace(/\}\)\(\);$/, "")
  );
}

/**
 * Insider is a marketing tool, so it starts only with marketing consent from the cookie banner.
 * The head script defines `window.__saInsiderBoot` (load ins.js, then queue context, page type and
 * init exactly as before) and runs it at once when consent is already stored. Otherwise nothing is
 * queued, stored or loaded, and the banner calls the same function when the shopper accepts.
 */
/** JSON for an inline script: `<` escaped so no value can close the script element. */
function serializeForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function insiderHeadScript(
  scriptSrc: string,
  localeConfig: LocaleConfig,
  context: InsiderPageContext,
  signedInCookie: string,
): string {
  // The page's language and market currency (no personal data), read by the boot body and by
  // `@/lib/insider`; written before anything is queued.
  return `(function(){window.__SA_INSIDER_ON__=true;window.__SA_INSIDER_CONTEXT__=${serializeForScript(context)};window.__saInsiderBoot=function(){if(window.__saInsiderBooted)return;window.__saInsiderBooted=true;try{var js=document.createElement("script");js.async=true;js.src=${JSON.stringify(scriptSrc)};document.head.appendChild(js);}catch(e){}${insiderQueueBootBody(localeConfig, signedInCookie)}};try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)})||"null");if(c&&c.version===${CONSENT_VERSION}&&c.marketing===true)window.__saInsiderBoot();}catch(e){}})();`;
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ site: string; locale: string }>;
}>) {
  const { site, locale } = await params;
  // The proxy only sends known addresses and configured languages here;
  // anything else (a hand-made internal path) is a 404.
  const siteKey = parseSiteKey(site);
  if (!siteKey || !isLocale(locale)) notFound();
  const [
    messages,
    storefrontHost,
    catalogMarket,
    registeredHost,
    serverMarkets,
  ] = await Promise.all([
    // Only what differs from English: English is in the browser bundle already (UAE-G841).
    loadClientMessages(locale),
    siteHost(),
    resolveCatalogMarketFor(locale),
    resolveStorefrontHost(),
    // Already read for the page's market (one request per render): handed to the browser too.
    loadServerMarkets(),
  ]);
  // What this address may load (analytics, Insider tag, promos, Maps): the
  // switchboard's answer for its market (ADR-005 phase E), cached per address.
  // A market page tree (`swissarabian.com~KSA`) only for one of the address's
  // markets: anything else is a hand-made internal path (never a cached page).
  if (siteKey.marketCode && catalogMarket.zoneCode !== siteKey.marketCode)
    notFound();
  // The market's languages (admin: Markets → languages). The proxy sends shoppers of a
  // language the market does not serve to its default language (307) before they get
  // here. It reads the market's languages from its own copy (refreshed every minute),
  // this page reads them live: for that minute after a language is switched off or on
  // the two disagree. A 404 then (and a 404 cached with the page until it revalidates)
  // would break a language that was, or is about to be, served; the page is drawn in
  // that website language instead and the proxy redirects as soon as its copy catches up.
  const marketConfig = marketLocaleConfig(catalogMarket.siteLanguages);
  const localeConfig: LocaleConfig = servesLocale(marketConfig, locale)
    ? marketConfig
    : { ...marketConfig, locales: [...marketConfig.locales, locale] };
  // On an address that serves several markets: that of this page tree.
  const integrations = await loadSiteIntegrations(
    registeredHost,
    siteKey.marketCode,
  );
  const { insiderTag } = integrations;
  // The market's menus, loaded here so the header and footer links are in the server HTML
  // (UAE-G375). A failed read fails the page like its other reads; ISR keeps the last good copy.
  const navigation = catalogMarket.zoneCode
    ? {
        zoneCode: catalogMarket.zoneCode,
        language: locale,
        payload: await fetchNavigation(catalogMarket.zoneCode, locale),
      }
    : null;
  // Which website / market this page is, for the brand's one tag setup.
  const marketContext = catalogMarket.market;
  const analyticsContext = {
    siteHost: storefrontHost,
    market: catalogMarket.zoneCode || null,
    country:
      "countryCode" in marketContext
        ? (marketContext.countryCode ?? null)
        : null,
    currency:
      "currencyCode" in marketContext
        ? (marketContext.currencyCode ?? null)
        : null,
    language: locale,
  };
  return (
    <html
      lang={locale}
      dir={dir(locale)}
      data-script={localeScript(locale) ?? undefined}
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        {/* This environment's settings for the browser (src/lib/config/runtime.ts): first. */}
        <ServerInlineScript html={runtimeConfigScript()} />
        {/* Opened inside checkout's payment window after a refusal: tells that window at once. */}
        <ServerInlineScript html={paymentReturnScript()} />
        {/* Brand-specific head tags (Swiss Arabian: font preloads). */}
        <BrandHead />
        <ServerInlineScript html={themeInitScript} />
        {/* Signed in? From the readable companion cookie, before the header paints (no "Sign in" flash). */}
        <ServerInlineScript
          html={sessionHintScript(
            sessionCookieNamesForHost(storefrontHost).signedIn,
          )}
        />
        {insiderTag ? (
          <ServerInlineScript
            html={insiderHeadScript(
              `https://${insiderTag.scriptHost}/ins.js?id=${encodeURIComponent(insiderTag.accountId)}`,
              localeConfig,
              insiderPageContext({
                locale,
                countryCode: analyticsContext.country,
                currency: analyticsContext.currency,
              }),
              sessionCookieNamesForHost(storefrontHost).signedIn,
            )}
          />
        ) : null}
      </head>
      <body className="flex min-h-dvh flex-col">
        <NavigationProgress />
        <AnalyticsScripts
          ids={integrations.analytics}
          context={analyticsContext}
        />
        {/* Outside the providers: the market provider inside them reads this list too (same answer on the server and in the browser). */}
        <ServerMarketsProvider value={serverMarkets}>
          <AppProviders
            storefrontHost={storefrontHost}
            locale={locale}
            messages={messages}
            localeConfig={localeConfig}
            integrations={integrations}
            marketTimeZone={marketTimeZone(catalogMarket.timeZone)}
            runtimeConfig={browserRuntimeConfig()}
          >
            {/* Inside the providers: it reads the address's Insider tag setting from them. Outside,
              it saw "tag off", so ins.js only loaded on the next page load after consent. */}
            <InsiderScripts />
            {/* Journeys, first-party tracking, on-site messages and the consent banner (inside the
              providers so the banner speaks the page's language). */}
            <JourneyEventsPoller />
            <PlatformTracker />
            <AdPixels />
            <WebVitalsTracker />
            <OnsiteMessageHost />
            <AssistantHost />
            <ConsentBanner />
            <NavigationProvider value={navigation}>
              {children}
            </NavigationProvider>
          </AppProviders>
        </ServerMarketsProvider>
      </body>
    </html>
  );
}
