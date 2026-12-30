"use client";

import { useBrandName } from "@/lib/storefront/StorefrontHostProvider";
import { useEffect, useRef } from "react";
import { useSessionView } from "@/features/auth/components/SessionSwitch";
import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { useHydrated } from "@/hooks/useHydrated";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { SapilLink } from "../../components/shared/SapilLink";
import { SOCIETY_BASE } from "./societyData";
import { V2CollectionsNav } from "../shop/V2CollectionsNav";

/** The v2 collection pages' header (the Scent Society design's own), with our search, account and bag. */
export function SocietyHeader({ tag }: { tag: string }) {
  const t = useSapilCopy();
  const tk = (key: string, values?: Record<string, string | number>) => t(`collectionV2.${key}` as SapilCopyKey, values);
  const hydrated = useHydrated();
  const brandName = useBrandName();
  const bagCount = useCartStore((s) => s.itemCount());
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const session = useSessionView();
  const signIn = useSignInLink();
  const accountLink = session === "signed-in" ? { href: "/account" } : signIn;
  const bar = useRef<HTMLElement>(null);
  // Over the page's light part (the full listing, SEO text) the header gets the room's colour behind it.
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const check = () => {
      const after = document.querySelector(".sv2-after");
      el.classList.toggle("solid", Boolean(after && after.getBoundingClientRect().top <= el.offsetHeight));
    };
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, []);
  return (
    <header ref={bar}>
      <SapilLink href="/" data-cur={tk("curHome").toUpperCase()} aria-label={tk("homeLabel")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src={`${SOCIETY_BASE}/logo-white.svg`} alt={brandName} />
      </SapilLink>
      <nav className="snav" aria-label={t("shopV2.navLabel")}>
        <V2CollectionsNav tone="dark" />
      </nav>
      <div className="right">
        <span className="htag">{tag}</span>
        <div className="tools">
          <button type="button" className="ico" aria-label={tk("search")} onClick={() => setSearchOpen(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
          </button>
          <SapilLink className="ico" aria-label={tk("account")} {...accountLink}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
          </SapilLink>
          <button type="button" className="ico" aria-label={tk("bag", { count: hydrated ? bagCount : 0 })} onClick={() => setCartOpen(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
            {hydrated && bagCount > 0 ? <b className="cnt">{bagCount}</b> : null}
          </button>
        </div>
      </div>
    </header>
  );
}
