"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { MessageKey } from "@/lib/i18n/messages";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { pageContainer } from "@/styles/siteChrome";
import {
  compAccBtn,
  compHeading,
  compItem,
  compMark,
  compPanel,
  compPanels,
  compTab,
  compTabActive,
  compTabs,
  composition,
  compositionEm,
  compositionEyebrow,
  compositionIntro,
  compositionTitle,
  notes,
  notesLevel,
  notesNames,
  notesRow,
  pdpCode,
  specs,
  specsRow,
} from "@/styles/pdpChrome";
import type { CatalogProduct } from "../../constants/catalogProducts";
import type { ProductDetailContent } from "../../constants/productDetailContent";
import type { PdpNoteRow, StorefrontPdpMetafields } from "../../types/pdpMetafields";
import type { StorefrontMetafield } from "../../types/storefrontMetafields";
import { noteNames } from "../../utils/pdpMetafields";
import { ProductMoreDetails } from "../moreDetails/ProductMoreDetails";
import { SHOP_MORE_DETAILS_CLASSES } from "../moreDetails/ShopMoreDetails";
import { useShopMoreDetailsWords } from "../moreDetails/useShopMoreDetailsWords";

/**
 * The fragrance pyramid tiers, worded per language. No longevity bars (the owner, 2026-12-16): the
 * store has no real lasting time per scent.
 */
const NOTE_LEVEL = {
  Top: "pdp.notes.level.Top",
  Heart: "pdp.notes.level.Heart",
  Base: "pdp.notes.level.Base",
} as const satisfies Record<PdpNoteRow["level"], MessageKey>;

/** Composition tabs; `label` is a message key. */
const TABS = [
  { id: "story", label: "pdp.composition.tab.story" },
  { id: "notes", label: "pdp.composition.tab.notes" },
  { id: "details", label: "pdp.composition.tab.details" },
  { id: "more", label: "moreDetails.title" },
  { id: "wear", label: "pdp.composition.tab.wear" },
  { id: "ship", label: "pdp.composition.tab.ship" },
  { id: "auth", label: "pdp.composition.tab.auth" },
] as const satisfies readonly { id: string; label: MessageKey }[];

type TabId = (typeof TABS)[number]["id"];

type PdpCompositionProps = {
  product: CatalogProduct;
  content: ProductDetailContent;
  metafields: StorefrontPdpMetafields | null | undefined;
  formatLabel: string;
  /** The product's own collection in this market (its "More from" collection), if any. */
  collectionName?: string | null;
  notesHeading: string;
  notesRows: PdpNoteRow[];
  notesBlurb?: string;
  showNotes: boolean;
  shippingCopy: string;
  resetKey: string;
  /** Website-visible fields without a layout of their own (`moreDetailsFields`): the "More details" tab. */
  moreDetails?: readonly StorefrontMetafield[];
};

/** The product's own SKU; none when the store has none (never made up, UAE-G219). */
function productCode(product: CatalogProduct): string | null {
  return product.sku?.trim() || null;
}

function CompItem({
  label,
  open,
  isDefault,
  onToggle,
  children,
}: {
  label: string;
  /** Picked by the shopper (or the desktop rotation). */
  open: boolean;
  /** The desktop tabs' first panel before anything is picked; the phone accordion keeps it closed. */
  isDefault: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className={compItem}>
      <h3 className={compHeading}>
        <button type="button" className={compAccBtn} aria-expanded={open} onClick={onToggle}>
          {label} <span className={compMark} aria-hidden="true" />
        </button>
      </h3>
      <div className={`${compPanel} ${isDefault && !open ? "max-[767px]:hidden" : ""}`} role="tabpanel" hidden={!open && !isDefault}>
        {children}
      </div>
    </div>
  );
}

export function PdpComposition({
  product,
  content,
  metafields,
  formatLabel,
  collectionName,
  notesHeading,
  notesRows,
  notesBlurb,
  showNotes,
  shippingCopy,
  resetKey,
  moreDetails = [],
}: PdpCompositionProps) {
  const t = useShopCopy();
  const moreDetailsWords = useShopMoreDetailsWords();
  const hasMoreDetails = moreDetails.length > 0;
  const code = productCode(product);

  // Details lists only the product's own facts (no house-wide "Origin", UAE-G363): empty without them.
  const hasDetails = Boolean(
    metafields?.fragrance_family_text?.trim() ||
      metafields?.perfumer?.trim() ||
      formatLabel.trim() ||
      collectionName?.trim(),
  );

  // A tab with nothing to say is not shown: no empty "How to wear" or
  // "Authenticity" panel, no story tab without a story (UAE-G216).
  const compositionTabs = useMemo(() => {
    return TABS.filter((tab) => {
      if (tab.id === "story") return Boolean(content.story?.trim());
      if (tab.id === "notes") return showNotes;
      if (tab.id === "wear") return Boolean(content.wear?.trim());
      if (tab.id === "ship") return Boolean(shippingCopy);
      if (tab.id === "auth") return Boolean(content.authenticity?.trim());
      if (tab.id === "details") return hasDetails;
      if (tab.id === "more") return hasMoreDetails;
      return true;
    });
  }, [content.story, content.wear, content.authenticity, showNotes, shippingCopy, hasDetails, hasMoreDetails]);

  // Tabs on desktop (one panel stays open) and an accordion below 767px, where every item starts
  // closed. The default is the same at every width, so the server's HTML is the page the shopper
  // gets (UAE-G864: it rendered the first panel open, then phones closed it after loading): the
  // first tab is selected, and on phones CSS keeps its panel closed until an item is tapped.
  const defaultTab: TabId = compositionTabs[0]?.id ?? "story";
  const [chosenTab, setChosenTab] = useState<TabId | null | undefined>(undefined);
  const [tabsPaused, setTabsPaused] = useState(false);
  const activeTab = chosenTab === undefined ? defaultTab : chosenTab;

  // New product or different tab set: back to the default, rotation resumed.
  const tabsKey = `${resetKey}|${compositionTabs.map((tab) => tab.id).join(",")}`;
  const [lastTabsKey, setLastTabsKey] = useState(tabsKey);
  if (lastTabsKey !== tabsKey) {
    setLastTabsKey(tabsKey);
    setChosenTab(undefined);
    setTabsPaused(false);
  }

  useEffect(() => {
    if (tabsPaused || typeof window === "undefined") return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!desktop.matches || reduce.matches) return;

    const tick = () => {
      if (!desktop.matches) return;
      setChosenTab((chosen) => {
        const current = chosen === undefined ? defaultTab : chosen;
        const index = compositionTabs.findIndex((tab) => tab.id === current);
        const next = compositionTabs[(index < 0 ? 0 : index + 1) % Math.max(compositionTabs.length, 1)];
        return next?.id ?? current ?? "story";
      });
    };

    const id = window.setInterval(tick, 3000);
    return () => window.clearInterval(id);
  }, [tabsPaused, resetKey, compositionTabs, defaultTab]);

  return (
    <section className={composition} data-band="cream" aria-labelledby="composition-heading">
      <div className={pageContainer}>
        <p className={compositionEyebrow}>{t("pdp.composition.eyebrow")}</p>
        <h2 className={compositionTitle} id="composition-heading">
          <TextWithLinks
            text={t("pdp.composition.title", linkSlots(["em"]))}
            links={{ em: <em className={compositionEm}>{t("pdp.composition.titleEm")}</em> }}
          />
        </h2>

        <div className={compTabs} role="tablist" aria-label={t("pdp.composition.tabs")}>
          {compositionTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`${compTab} ${activeTab === tab.id ? compTabActive : ""}`}
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => {
                setTabsPaused(true);
                setChosenTab(tab.id);
              }}
            >
              {tab.id === "notes" ? notesHeading : t(tab.label)}
            </button>
          ))}
        </div>

        <div className={compPanels}>
          {compositionTabs.map((tab) => (
            <CompItem
              key={tab.id}
              label={tab.id === "notes" ? notesHeading : t(tab.label)}
              open={chosenTab === tab.id}
              isDefault={chosenTab === undefined && tab.id === defaultTab}
              onToggle={() => {
                setTabsPaused(true);
                // An accordion: tapping the open item closes it.
                setChosenTab((current) => (current === tab.id ? null : tab.id));
              }}
            >
              {tab.id === "story" ? <p className={compositionIntro}>{content.story}</p> : null}
              {tab.id === "notes" ? (
                <>
                  <ul className={notes} role="list">
                    {notesRows.map((row) => (
                      <li className={notesRow} key={row.level}>
                        <p className={notesLevel}>{t(NOTE_LEVEL[row.level])}</p>
                        <p className={notesNames}>{noteNames(row.names).join(" · ")}</p>
                      </li>
                    ))}
                  </ul>
                  {notesBlurb ? <p className={compositionIntro}>{notesBlurb}</p> : null}
                </>
              ) : null}
              {tab.id === "details" ? (
                <dl className={specs}>
                  {metafields?.fragrance_family_text?.trim() ? (
                    <div className={specsRow}>
                      <dt>{t("pdp.composition.family")}</dt>
                      <dd>{metafields.fragrance_family_text.trim()}</dd>
                    </div>
                  ) : null}
                  {metafields?.perfumer?.trim() ? (
                    <div className={specsRow}>
                      <dt>{t("pdp.composition.perfumer")}</dt>
                      <dd>{metafields.perfumer.trim()}</dd>
                    </div>
                  ) : null}
                  {formatLabel.trim() ? (
                    <div className={specsRow}>
                      <dt>{t("pdp.composition.format")}</dt>
                      <dd>{formatLabel.trim()}</dd>
                    </div>
                  ) : null}
                  {/* The product's real collection; never an invented one (UAE-G216). */}
                  {collectionName?.trim() ? (
                    <div className={specsRow}>
                      <dt>{t("pdp.composition.collection")}</dt>
                      <dd>{collectionName.trim()}</dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
              {tab.id === "more" ? (
                <ProductMoreDetails fields={moreDetails} words={moreDetailsWords} classes={SHOP_MORE_DETAILS_CLASSES} />
              ) : null}
              {tab.id === "wear" ? <p>{content.wear}</p> : null}
              {tab.id === "ship" && content.shipping ? <p>{content.shipping}</p> : null}
              {tab.id === "auth" ? <p>{content.authenticity}</p> : null}
            </CompItem>
          ))}
        </div>

        {code ? <p className={pdpCode}>{t("pdp.composition.code", { code })}</p> : null}
      </div>
    </section>
  );
}
