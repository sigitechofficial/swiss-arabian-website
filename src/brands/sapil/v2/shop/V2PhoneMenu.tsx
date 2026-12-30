"use client";

import type { ReactNode } from "react";
import { SideSheet } from "@/components/ui/SideSheet";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { useV2Collections } from "./useV2Collections";

/**
 * The v2 phone menu (shop pages and the landing) on the shop's one side panel (`SideSheet`: focus kept inside,
 * Escape and the backdrop close it): Shop all, the market's collections (its header menu), all collections, the market.
 */
export function V2PhoneMenu({ open, logo, marketPill, onClose }: { open: boolean; logo: ReactNode; marketPill?: string | null; onClose: () => void }) {
  const t = useSapilCopy();
  const collections = useV2Collections();
  return (
    <SideSheet open={open} onClose={onClose} side="start" label={t("shopV2.menu")} className="v2-menu-panel">
      <div className="sv2 v2-sheet">
        <div className="v2-sheet-top">
          {logo}
          <button type="button" className="ico" aria-label={t("shopV2.closeMenu")} onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <SapilLink className="v2-sheet-big" href="/products" onClick={onClose}>{t("shopV2.navShopAll")}</SapilLink>
        <div className="v2-sheet-lab">{t("shopV2.navCollections")}</div>
        <ul>
          {collections.map((l) => (
            <li key={l.id}>
              <SapilLink href={l.href} onClick={onClose}>{l.label}</SapilLink>
            </li>
          ))}
          <li>
            <SapilLink href="/collections" onClick={onClose}>{t("shopV2.allCollections")}</SapilLink>
          </li>
        </ul>
        {marketPill ? <span className="pill">{marketPill}</span> : null}
      </div>
    </SideSheet>
  );
}
