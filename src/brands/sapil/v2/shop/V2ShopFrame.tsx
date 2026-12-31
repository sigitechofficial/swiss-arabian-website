"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { V2PhoneMenu } from "./V2PhoneMenu";
import { createPortal } from "react-dom";
import { useSessionView } from "@/features/auth/components/SessionSwitch";
import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { useMarketSettings } from "@/features/markets/hooks/useMarketSettings";
import { useStorefrontMarkets } from "@/features/markets/hooks/useStorefrontMarkets";
import { useHydrated } from "@/hooks/useHydrated";
import { useBrandName } from "@/lib/storefront/StorefrontHostProvider";
import { useMarket } from "@/providers/MarketProvider";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { SapilLink } from "../../components/shared/SapilLink";
import { useSapilPrice } from "../../components/shared/useSapilPrice";
import { V2_ASSETS } from "../home/homeV2Data";
import { V2Footer, useV2MarketName } from "../shared/V2Footer";
import { V2CollectionsNav } from "./V2CollectionsNav";
import { useV2Chrome } from "./useV2Chrome";

/** The v2 announcement line: the market's own delivery and return promises (Markets, After-sales), never typed. */
export function useV2Announcement(): string | null {
  const t = useSapilCopy();
  const money = useSapilPrice();
  const settings = useMarketSettings();
  const { marketId } = useMarket();
  const markets = useStorefrontMarkets().data?.markets ?? [];
  const current = markets.find((m) => m.zoneCode === marketId) ?? null;
  const threshold = settings.freeDeliveryThreshold != null && settings.currencyCode ? money(settings.freeDeliveryThreshold, settings.currencyCode) : null;
  const days = current?.returnWindows?.returnWindowDays ?? null;
  if (!threshold) return null;
  return days ? t("homeV2.announcement", { threshold, days }) : t("homeV2.announcementNoReturn", { threshold });
}

export const V2Icon = {
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
  ),
  account: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
  ),
  bag: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
  ),
};

/**
 * The one v2 header, on every v2 page and always on screen (owner 2026-12-30): Collections menu and Shop all (a
 * menu button on phones), the logo in the middle, search, account, bag, the market and Shop now.
 * - `tone="dark"`: the collection pages' dark rooms (light type, see-through over the room, solid over the full
 *   listing that follows the story).
 * - `overlay`: fixed over a full-screen first scene (landing, collection pages) instead of taking room on the page.
 * - `checkout`: from 1024px the same header; below it the slim checkout header (Back to bag, logo, Secure
 *   checkout), as checkout's Design 1 (owner 2026-12-11).
 */
export function V2ShopHeader({ checkout = false, tone = "light", overlay = false }: { checkout?: boolean; tone?: "light" | "dark"; overlay?: boolean }) {
  const t = useSapilCopy();
  const tk = (key: string, values?: Record<string, string | number>) => t(`homeV2.${key}` as SapilCopyKey, values);
  const brandName = useBrandName();
  const hydrated = useHydrated();
  const bagCount = useCartStore((s) => s.itemCount());
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const session = useSessionView();
  const signIn = useSignInLink();
  const accountLink = session === "signed-in" ? { href: "/account" } : signIn;
  const settings = useMarketSettings();
  const { marketId } = useMarket();
  const markets = useStorefrontMarkets().data?.markets ?? [];
  const marketName = useV2MarketName();
  const current = markets.find((m) => m.zoneCode === marketId) ?? null;
  const marketPill = current ? tk("marketPill", { market: marketName(current), currency: settings.currencyCode ?? "" }) : null;
  const announcement = useV2Announcement();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [path, setPath] = useState(pathname);
  if (path !== pathname) {
    setPath(pathname);
    setMenu(false);
  }
  // Dark rooms: the header turns solid once the light part after the story (the full listing) reaches it.
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bar.current;
    if (!el || tone !== "dark") return;
    const check = () => {
      const after = document.querySelector(".sv2-after");
      el.classList.toggle("solid", Boolean(after && after.getBoundingClientRect().top <= el.offsetHeight));
    };
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, [tone]);

  const logoSrc = tone === "dark" ? `${V2_ASSETS}/society/logo-white.svg` : `${V2_ASSETS}/logo.svg`;
  const logo = (
    <SapilLink href="/" className="v2-logo" aria-label={tk("home")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo" src={logoSrc} alt={brandName} />
    </SapilLink>
  );

  const menuLogo = (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="logo" src={`${V2_ASSETS}/logo.svg`} alt={brandName} />
  );

  const full = (
    <header className="v2h">
      <nav aria-label={tk("navMain")}>
        <button type="button" className="v2-menu ico" aria-label={t("shopV2.menu")} aria-expanded={menu} onClick={() => setMenu(true)}>
          {V2Icon.menu}
        </button>
        <span className="v2-links">
          <V2CollectionsNav tone={tone} />
        </span>
      </nav>
      {logo}
      <div className="hr">
        <button type="button" className="ico" aria-label={tk("search")} onClick={() => setSearchOpen(true)}>
          {V2Icon.search}
        </button>
        <SapilLink className="ico" aria-label={tk("account")} {...accountLink}>
          {V2Icon.account}
        </SapilLink>
        <button type="button" className="ico" aria-label={tk("bag", { count: hydrated ? bagCount : 0 })} onClick={() => setCartOpen(true)}>
          {V2Icon.bag}
          {hydrated && bagCount > 0 ? <b className="cnt">{bagCount}</b> : null}
        </button>
        {marketPill ? <span className="pill rg">{marketPill}</span> : null}
        <SapilLink className="pill cp" href="/products">{tk("shopNow")}</SapilLink>
      </div>
    </header>
  );

  return (
    <div ref={bar} className={`sv2 sv2s-top ${tone}${overlay ? " ovl" : ""}${checkout ? " co" : ""}`}>
      {announcement && !checkout ? <div className="ann">{announcement}</div> : null}
      {checkout ? (
        <>
          <div className="co-wide">{full}</div>
          <header className="v2h co co-narrow">
            <SapilLink href="/cart" className="v2-back">{t("shopV2.backToBag")}</SapilLink>
            {logo}
            <span className="v2-secure">{t("shopV2.secureCheckout")}</span>
          </header>
        </>
      ) : (
        full
      )}
      <V2PhoneMenu open={menu} logo={menuLogo} marketPill={marketPill} onClose={() => setMenu(false)} />
    </div>
  );
}

/**
 * A v2 shop page: the v2 header, the page, and the v2 footer in the shop frame's footer slot (after the market's
 * SEO text). `.sv2-page` hides the Design 1 top bar, header and footer (v2Shop.css); the shop's search, bag panel,
 * toasts and gift choice stay.
 */
export function V2ShopFrame({ children, checkout = false, className = "" }: { children: ReactNode; checkout?: boolean; className?: string }) {
  const hydrated = useHydrated();
  const chrome = useV2Chrome();
  const footSlot = hydrated ? document.getElementById("sapil-v2-footer-slot") : null;
  // Home on Design 1: the v2 page in the site's own header and footer, the landing page's (useV2Chrome).
  if (!chrome) return <div className={`sv2s ${className}`}>{children}</div>;
  return (
    <div className={`sv2-page sv2s-page${checkout ? " sv2s-co" : ""}`}>
      <V2ShopHeader checkout={checkout} />
      <div className={`sv2s ${className}`}>{children}</div>
      {footSlot ? createPortal(<div className="sv2">{<V2Footer />}</div>, footSlot) : null}
    </div>
  );
}
