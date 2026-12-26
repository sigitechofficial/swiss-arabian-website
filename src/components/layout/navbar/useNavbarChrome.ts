"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguageSwitch } from "@/hooks/useLanguageSwitch";
import { useAuthStore } from "@/stores/useAuthStore";
import { useSessionView } from "@/features/auth/components/SessionSwitch";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { useMarket } from "@/providers/MarketProvider";
import { useHydrated } from "@/hooks/useHydrated";
import { OVERLAY_OPEN_ATTRIBUTE, useOverlayLock } from "@/lib/layout/overlayLock";
import { nextPhoneHeader, phoneHeaderAtStart, watchShopperScroll } from "./phoneHeaderHide";

/** Phones hide the whole header on the way down, wider screens only its top bar (`siteHeader`'s classes). */
const PHONE = "(max-width: 767px)";

/** How long the header must keep one size before it is read (longer than its scroll animation). */
const HEADER_SETTLE_MS = 500;

export function useNavbarChrome() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  // The header's account slot: known on the first paint, not only after the session is restored.
  const session = useSessionView();
  const persistedItemCount = useCartStore((s) => s.itemCount());
  // Persisted cart count is browser-only: show it after hydration.
  const mounted = useHydrated();
  const itemCount = mounted ? persistedItemCount : 0;
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const searchOpen = useUiStore((s) => s.searchOpen);
  const [openMega, setOpenMega] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  // The phone menu covers the page: the page stays put and the chat button hides (UAE-G715).
  useOverlayLock(mobileOpen);
  const pathname = usePathname();
  const { languageId, setLanguageId } = useLanguageSwitch();

  // Close menus on navigation. Adjusting state while rendering (React's
  // "reset state when a value changes" pattern) avoids an extra effect pass.
  const [menuPathname, setMenuPathname] = useState(pathname);
  if (menuPathname !== pathname) {
    setMenuPathname(pathname);
    setOpenMega(null);
    setMobileOpen(false);
    setMobileGroup(null);
  }
  const { marketId, setMarketId, regionOptions, languageOptions } = useMarket();
  const regionId = marketId || regionOptions[0]?.id || "";
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const SHRINK_AT = 40;
    const RESTORE_AT = 0;
    const TOPBAR_HIDE_AFTER = 48;
    const DIR_DELTA = 8;
    // As the header stands now: on a new page it can still be in its scrolled, shorter form. Assumed
    // full, it was never restored, and the page kept a 20px strip under it (owner, 2026-12-17).
    let condensed = header.dataset.scrolled === "true";
    let topbarHidden = false;
    let lastY = window.scrollY;
    let overHero = header.getAttribute("data-home") === "true";
    let frame = 0;
    const root = document.documentElement;
    const phone = window.matchMedia(PHONE);
    const shopperScroll = watchShopperScroll();
    let phoneHeader = phoneHeaderAtStart(lastY);
    // The keyboard's focus is in the header. A swipe ends the hold: closing the menu gives the focus
    // back to its button, and the header then never went away again.
    let focusHolds = false;
    // The tallest the screen has been at this width (a turned phone starts again): with it the
    // page's end stays put while the address bar folds.
    let tallest = window.innerHeight;
    let width = window.innerWidth;

    const apply = (next: boolean) => {
      if (next === condensed) return;
      condensed = next;
      header.dataset.scrolled = next ? "true" : "false";
    };

    const applyTopbarHidden = (next: boolean) => {
      if (next === topbarHidden) return;
      topbarHidden = next;
      header.dataset.topbarHidden = next ? "true" : "false";
    };

    const applyOverHero = (next: boolean) => {
      if (next === overHero) return;
      overHero = next;
      header.dataset.overHero = next ? "true" : "false";
    };

    const syncTopbarHeight = () => {
      if (topbarHidden) return;
      const topbar = header.querySelector("[data-topbar]");
      const height = topbar?.getBoundingClientRect().height ?? 0;
      if (height) header.style.setProperty("--topbar-h", `${Math.round(height)}px`);
    };

    const readPhone = () => {
      tallest = window.innerWidth === width ? Math.max(tallest, window.innerHeight) : window.innerHeight;
      width = window.innerWidth;
      const end = Math.max(0, root.scrollHeight - tallest);
      const view = window.visualViewport;
      if (shopperScroll.byPointer()) focusHolds = false;
      phoneHeader = nextPhoneHeader(phoneHeader, {
        y: Math.min(end, Math.max(0, window.scrollY)),
        headerHeight: header.offsetHeight,
        offsetTop: Math.round(view?.offsetTop ?? 0),
        scale: view?.scale ?? 1,
        byShopper: shopperScroll.active(),
        keepShown: root.hasAttribute(OVERLAY_OPEN_ATTRIBUTE) || (focusHolds && header.contains(document.activeElement)),
      });
      applyTopbarHidden(phoneHeader.hidden);
    };

    const read = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      apply(condensed ? y > RESTORE_AT : y > SHRINK_AT);
      const goingDown = y > lastY + DIR_DELTA;
      const goingUp = y < lastY - DIR_DELTA;
      if (phone.matches) readPhone();
      else if (y <= RESTORE_AT) applyTopbarHidden(false);
      else if (goingDown && y > TOPBAR_HIDE_AFTER) applyTopbarHidden(true);
      else if (goingUp) applyTopbarHidden(false);
      lastY = y;
      if (header.getAttribute("data-home") !== "true") {
        applyOverHero(false);
        return;
      }
      const hero = document.querySelector(".landing > .hero");
      if (!(hero instanceof HTMLElement)) {
        applyOverHero(y <= RESTORE_AT);
        return;
      }
      applyOverHero(hero.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom);
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(read);
    };

    header.dataset.overHero = overHero ? "true" : "false";
    header.dataset.topbarHidden = "false";
    syncTopbarHeight();
    apply(window.scrollY > SHRINK_AT);
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // A phone's header comes back for a menu or a sheet, and for the keyboard's focus.
    const overlays = new MutationObserver(onScroll);
    overlays.observe(root, { attributes: true, attributeFilter: [OVERLAY_OPEN_ATTRIBUTE] });
    const onFocus = (event: FocusEvent) => {
      focusHolds = event.target instanceof Element && event.target.matches(":focus-visible");
      onScroll();
    };
    header.addEventListener("focusin", onFocus);
    return () => {
      shopperScroll.stop();
      overlays.disconnect();
      header.removeEventListener("focusin", onFocus);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    let frozen = 0;

    const measureExpanded = (allowShrink = false) => {
      // Never sample the condensed/mid-transition header. Writing those
      // heights into --site-header-h resizes the spacer + hero and the
      // page jumps when scrolling back to the top.
      if (header.getAttribute("data-scrolled") === "true") return;
      const height = Math.round(header.getBoundingClientRect().height);
      if (!height) return;
      if (!allowShrink && frozen && height < frozen - 1) return;
      if (height === frozen) return;
      frozen = height;
      document.documentElement.style.setProperty("--site-header-h", `${frozen}px`);
    };

    measureExpanded(true);
    const onResize = () => measureExpanded(true);
    window.addEventListener("resize", onResize);
    void document.fonts?.ready.then(() => measureExpanded(true));
    const images = header.querySelectorAll("img");
    images.forEach((img) => {
      if (!img.complete) img.addEventListener("load", onResize, { once: true });
    });
    // Any change of the header's own size once it has settled (QA-50: the phone header is taller
    // at first paint, with the menu's placeholder row; when that row went away no resize, font or
    // image event fired, so the first height stuck and left a 44px gap above the page on the Front
    // Door address). Read after the size stops changing, so the shrink/expand animation on scroll
    // is never sampled half-way.
    let settle = 0;
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            window.clearTimeout(settle);
            settle = window.setTimeout(() => measureExpanded(true), HEADER_SETTLE_MS);
          });
    observer?.observe(header);
    return () => {
      window.removeEventListener("resize", onResize);
      images.forEach((img) => img.removeEventListener("load", onResize));
      observer?.disconnect();
      window.clearTimeout(settle);
    };
  }, []);

  // The DOM ref is returned apart from the render state: children receive
  // `chrome` during render, and a ref must not travel inside render data.
  return {
    headerRef,
    chrome: {
      pathname,
      isAuthenticated,
      session,
      itemCount,
      setCartOpen,
      setSearchOpen,
      searchOpen,
      openMega,
      setOpenMega,
      mobileOpen,
      setMobileOpen,
      mobileGroup,
      setMobileGroup,
      languageId,
      languageOptions,
      setLanguageId,
      regionId,
      regionOptions,
      setMarketId,
    },
  };
}

export type NavbarChrome = ReturnType<typeof useNavbarChrome>["chrome"];
