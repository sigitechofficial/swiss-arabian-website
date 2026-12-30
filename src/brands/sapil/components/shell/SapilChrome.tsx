"use client";

import { useBrandSocialLinks } from "@/lib/social/brandSocialLinks";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SapilBagDrawer } from "@/brands/sapil/components/bag/SapilBagDrawer";
import { useAnnouncementBar, useCmsGlobalRegion, useFooterContent } from "@/features/cms/hooks/useCmsGlobalRegion";
import { useMarketSettings } from "@/features/markets/hooks/useMarketSettings";
import { useStorefrontMarkets } from "@/features/markets/hooks/useStorefrontMarkets";
import { useNavigation } from "@/features/navigation";
import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { GiftChoiceHost } from "@/features/promotions/components/GiftChoiceHost";
import { SapilGiftChoiceDialog } from "../bag/SapilGiftChoiceDialog";
import { useHydrated } from "@/hooks/useHydrated";
import { useSessionView } from "@/features/auth/components/SessionSwitch";
import { useBrandName, useStorefrontLogo } from "@/lib/storefront/StorefrontHostProvider";
import { stripLocalePrefix } from "@/lib/i18n/localePath";
import { useMarket } from "@/providers/MarketProvider";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilFooterView } from "./SapilFooter";
import { SapilCheckoutHeader } from "./SapilCheckoutHeader";
import { SapilHeader, type SapilLogo } from "./SapilHeader";
import { SapilLocaleSwitcher } from "./SapilLocaleSwitcher";
import { SapilMarketMenu } from "./SapilMarketMenu";
import { SapilPhoneMenu } from "./SapilPhoneMenu";
import { SapilSearchDialog } from "./SapilSearchDialog";
import { SapilShopBy, priceEditChip } from "./SapilShopBy";
import { SapilToastHost } from "./SapilToastHost";
import { SapilTopBar } from "./SapilTopBar";
import { useChromeHeights } from "./useChromeHeights";
import { footerColumnsFromNav, menuItemsFromNav, shopByChips } from "./shellData";
import { useSapilPrice } from "../shared/useSapilPrice";

function useSapilLogo(): SapilLogo {
  const { src, alt, width, height } = useStorefrontLogo();
  return { src, alt, width, height };
}

/**
 * The Sapil chrome around every page: top bar (announcement, market and language), header, "Shop by" row, phone
 * menu, search, footer, toasts and the bag. Data comes from the shared hooks and stores.
 *
 * `chrome="checkout"` (C118) swaps the top bar, header, "Shop by" row, phone menu, search and country prompt for
 * the checkout's own header; the footer, toasts and the bag (checkout's "Bag" step opens it) stay.
 */
export function SapilChrome({
  children,
  beforeFooter,
  chrome = "shop",
}: {
  children: ReactNode;
  beforeFooter?: ReactNode;
  chrome?: "shop" | "checkout";
}) {
  const checkout = chrome === "checkout";
  const t = useSapilCopy();
  const price = useSapilPrice();
  const logo = useSapilLogo();
  const brand = useBrandName();
  const pathname = stripLocalePrefix(usePathname() || "/");
  const { marketId } = useMarket();
  const { headerNav, shopByNav, footerItems, isLoading } = useNavigation(marketId || undefined);
  const settings = useMarketSettings();
  const announcement = useAnnouncementBar();
  // Both rows load in the browser once the market is known. Until their data
  // arrives, hold their height (server HTML included) so the page doesn't jump
  // (CLS); a market without them collapses the space once the answer is in.
  const announcementRegion = useCmsGlobalRegion("announcement-bar");
  const announcementPending = !announcementRegion.data && !announcementRegion.isError;
  const markets = useStorefrontMarkets();
  const shopByPending = (!markets.data && !markets.isError) || isLoading;
  const onSearchPage = pathname === "/search" || pathname.startsWith("/search/");
  const footer = useFooterContent();
  const socialLinks = useBrandSocialLinks();
  const hydrated = useHydrated();
  const mainRef = useRef<HTMLElement>(null);
  useChromeHeights(mainRef);
  const persistedCount = useCartStore((s) => s.itemCount());
  // The persisted bag lives in the browser: show its count after hydration.
  const bagCount = hydrated ? persistedCount : 0;
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  const menu = useMemo(() => menuItemsFromNav(headerNav), [headerNav]);
  const chips = useMemo(() => shopByChips(shopByNav, headerNav), [shopByNav, headerNav]);
  const columns = useMemo(() => footerColumnsFromNav(footerItems), [footerItems]);
  const sale = priceEditChip(settings.priceEditTiers, settings.currencyCode, (amount) => t("shell.underPrice", { amount }), price);
  // The account link, signed in or not from the first paint (SessionSwitch). Signed out: sign in and
  // come back to this page.
  const session = useSessionView();
  const signIn = useSignInLink();
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const openSearch = useCallback(() => setSearchOpen(true), [setSearchOpen]);

  const storeHeader = (
    <SapilHeader
      logo={logo}
      menu={menu}
      menuLoading={isLoading}
      pathname={pathname}
      bagCount={bagCount}
      session={session}
      signIn={signIn}
      onOpenMenu={() => setMenuOpen(true)}
      onOpenSearch={openSearch}
      onOpenBag={() => setCartOpen(true)}
    />
  );
  const phoneMenu = (
    <SapilPhoneMenu
      open={menuOpen}
      onClose={closeMenu}
      logo={logo}
      menu={menu}
      quickLinks={[...chips, ...(sale ? [sale] : [])]}
      session={session}
      signIn={signIn}
      onOpenSearch={openSearch}
    />
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-[8px] focus:start-[8px] focus:z-[90] focus:bg-sapil-white focus:px-[16px] focus:py-[10px] focus:rounded-full"
      >
        {t("common.skipToContent")}
      </a>
      {checkout ? (
        // Owner, 2026-12-11 ("yes ... for desktop"): from 1024px checkout has the store header (menu,
        // search, bag, as Swiss Arabian e17a6176); phones and tablets keep the slim checkout header.
        // `contents` keeps each header sticky to the page, not to its wrapper.
        <>
          <div className="hidden min-[1024px]:contents">{storeHeader}</div>
          <div className="contents min-[1024px]:hidden">
            <SapilCheckoutHeader logo={logo} />
          </div>
          {phoneMenu}
        </>
      ) : (
        // `data-sapil-chrome`: the shop chrome a page with its own (the v2 landing page) can hide.
        <div data-sapil-chrome="" className="contents">
          <SapilTopBar
            items={announcementPending ? [] : announcement.items}
            intervalMs={announcement.rotationIntervalMs}
            lang={announcement.otherLanguage}
            pending={announcementPending}
            tools={<SapilMarketMenu compact />}
          />
          {storeHeader}
          {/* The search page has its own starting points (recent and popular searches): no Shop-by row
              repeating them above it (owner 2026-12-30). */}
          {onSearchPage ? null : shopByPending ? (
            <div aria-hidden="true" data-sapil-reserve="shop-by" className="bg-sapil-white border-b border-sapil-line h-[55px] max-760:h-[53px]" />
          ) : (
            <SapilShopBy
              chips={chips}
              pathname={pathname}
              currency={settings.currencyCode}
              priceEditTiers={settings.priceEditTiers}
              freeDeliveryThreshold={settings.freeDeliveryThreshold}
              cashOnDelivery={settings.cashOnDelivery}
            />
          )}
          {phoneMenu}
        </div>
      )}
      <main ref={mainRef} id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      {beforeFooter}
      <div data-sapil-chrome="" className="contents">
      <SapilFooterView
        logo={logo}
        columns={columns}
        columnsLoading={isLoading}
        newsletterHeading={footer.newsletterHeading}
        newsletterPlaceholder={footer.newsletterPlaceholder}
        newsletterButtonLabel={footer.newsletterButtonLabel}
        copyright={footer.copyrightText || t("shell.copyright", { year: new Date().getFullYear(), brand })}
        legalEnd={<SapilLocaleSwitcher />}
        socialLinks={socialLinks}
      />
      </div>
      {/* The v2 landing page draws its own footer here, after the market's SEO text. */}
      <div id="sapil-v2-footer-slot" className="contents" />
      {/* Search opens from the store header, on checkout's desktop header too. */}
      <SapilSearchDialog quickLinks={[...chips, ...(sale ? [sale] : [])]} menu={menu} />
      <SapilToastHost />
      <SapilBagDrawer />
      <GiftChoiceHost Modal={SapilGiftChoiceDialog} />
    </div>
  );
}
