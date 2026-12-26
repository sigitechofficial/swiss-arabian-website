"use client";

import { useEffect, useId, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { MessageKey } from "@/lib/i18n/messages";
import { isRtl } from "@/lib/i18n/locales";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { pageContainer } from "@/styles/siteChrome";
import {
  compAccBtn,
  compCode,
  compHeading,
  compItem,
  compLabel,
  compLink,
  compMark,
  compPanel,
  compPanelClosed,
  compPanelInactive,
  compPanels,
  compRow,
  compRows,
  compTab,
  compTabActive,
  compTabs,
  compValue,
  compValueAny,
  compValueLinks,
  compText,
  composition,
  compositionTitle,
} from "@/styles/pdpChrome";
import type { CatalogProduct } from "../../constants/catalogProducts";
import type { ProductDetailContent } from "../../constants/productDetailContent";
import type { PdpNoteRow, StorefrontPdpMetafields } from "../../types/pdpMetafields";
import type { StorefrontMetafield } from "../../types/storefrontMetafields";
import type { PolicyLink } from "@/features/site-pages/policyLinks";
import type { ShippingRow } from "../../utils/pdpShipping";
import { noteNames } from "../../utils/pdpMetafields";
import { ProductMoreDetails } from "../moreDetails/ProductMoreDetails";
import { SHOP_MORE_DETAILS_CLASSES } from "../moreDetails/ShopMoreDetails";
import { useShopMoreDetailsWords } from "../moreDetails/useShopMoreDetailsWords";
import { PdpReadMoreRows, PdpReadMoreText } from "./PdpReadMore";

/**
 * The fragrance pyramid tiers, worded per language. No longevity bars (the owner, 2026-12-16): the
 * store has no real lasting time per scent.
 */
const NOTE_LEVEL = {
  Top: "pdp.notes.level.Top",
  Heart: "pdp.notes.level.Heart",
  Base: "pdp.notes.level.Base",
} as const satisfies Record<PdpNoteRow["level"], MessageKey>;

/** How long each tab stays before the next one shows by itself. */
const TAB_TIME_MS = 3000;

const MORE_DETAILS_CLASSES = {
  ...SHOP_MORE_DETAILS_CLASSES,
  list: compRows,
  row: compRow,
  term: compLabel,
  value: compValueAny,
};

type ItemId = "story" | "notes" | "details" | "more" | "wear" | "ship" | "auth";

type Item = { id: ItemId; label: string; content: ReactNode };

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
  /** The Shipping tab: the market's delivery facts and the policy pages it publishes. */
  shippingRows?: readonly ShippingRow[];
  policyLinks?: readonly PolicyLink[];
  resetKey: string;
  /** Website-visible fields without a layout of their own (`moreDetailsFields`): the "More details" tab. */
  moreDetails?: readonly StorefrontMetafield[];
};

/** The product's own SKU; none when the store has none (never made up, UAE-G219). */
function productCode(product: CatalogProduct): string | null {
  return product.sku?.trim() || null;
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
  shippingRows = [],
  policyLinks = [],
  resetKey,
  moreDetails = [],
}: PdpCompositionProps) {
  const t = useShopCopy();
  const moreDetailsWords = useShopMoreDetailsWords();
  const rtl = isRtl(useShopLocale());
  const idBase = useId();
  const code = productCode(product);

  // Tabs from tablets up, an accordion on phones. The two keep their own state: a tab is always
  // chosen, while the accordion starts closed. Only CSS tells them apart, so the server's HTML is
  // the page the shopper gets at every width (UAE-G864).
  const [chosenTab, setChosenTab] = useState<ItemId | null>(null);
  const [openItem, setOpenItem] = useState<ItemId | null>(null);
  /** The part whose "Read more" is open; choosing another tab or item closes it. */
  const [expanded, setExpanded] = useState<ItemId | null>(null);
  /** The shopper chose something: the tabs never switch by themselves again. */
  const [settled, setSettled] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  // Another product: back to the start.
  const [lastResetKey, setLastResetKey] = useState(resetKey);
  if (lastResetKey !== resetKey) {
    setLastResetKey(resetKey);
    setChosenTab(null);
    setOpenItem(null);
    setExpanded(null);
    setSettled(false);
  }

  const readMore = (id: ItemId) => ({
    open: expanded === id,
    onOpenChange: (open: boolean) => {
      setSettled(true);
      setExpanded(open ? id : null);
    },
  });

  // The product's own facts only: no house-wide "Origin" (UAE-G363), no invented collection (UAE-G216).
  const facts = [
    { label: t("pdp.composition.family"), value: metafields?.fragrance_family_text?.trim() },
    { label: t("pdp.composition.perfumer"), value: metafields?.perfumer?.trim() },
    { label: t("pdp.composition.format"), value: formatLabel.trim() },
    { label: t("pdp.composition.collection"), value: collectionName?.trim(), valueClass: "capitalize" },
  ].filter((fact) => fact.value);

  // A tab with nothing to say is not shown: no empty "How to wear" or "Authenticity", no story tab
  // without a story (UAE-G216).
  const storyText = content.story.trim();
  const items: Item[] = [];
  const add = (id: ItemId, label: string, content: ReactNode) => items.push({ id, label, content });

  if (storyText) add("story", t("pdp.composition.tab.story"), <PdpReadMoreText text={storyText} {...readMore("story")} />);
  if (showNotes) {
    add(
      "notes",
      notesHeading,
      <>
        <ul className={compRows} role="list">
          {notesRows.map((row) => (
            <li className={compRow} key={row.level}>
              <p className={compLabel}>{t(NOTE_LEVEL[row.level])}</p>
              <p className={compValue}>{noteNames(row.names).join(" · ")}</p>
            </li>
          ))}
        </ul>
        {notesBlurb ? <p className={compText}>{notesBlurb}</p> : null}
      </>,
    );
  }
  if (facts.length) {
    add(
      "details",
      t("pdp.composition.tab.details"),
      <dl className={compRows}>
        {facts.map((fact) => (
          <div className={compRow} key={fact.label}>
            <dt className={compLabel}>{fact.label}</dt>
            <dd className={`${compValue} ${fact.valueClass ?? ""}`}>{fact.value}</dd>
          </div>
        ))}
      </dl>,
    );
  }
  if (moreDetails.length) {
    add(
      "more",
      t("moreDetails.title"),
      <PdpReadMoreRows count={moreDetails.length} {...readMore("more")}>
        <ProductMoreDetails fields={moreDetails} words={moreDetailsWords} classes={MORE_DETAILS_CLASSES} />
      </PdpReadMoreRows>,
    );
  }
  if (content.wear.trim()) {
    add("wear", t("pdp.composition.tab.wear"), <PdpReadMoreText text={content.wear.trim()} {...readMore("wear")} />);
  }
  if (shippingRows.length || policyLinks.length) {
    add(
      "ship",
      t("pdp.composition.tab.ship"),
      <dl className={compRows}>
        {shippingRows.map((row) => (
          <div className={compRow} key={row.key}>
            <dt className={compLabel}>{row.label}</dt>
            <dd className={compValue}>{row.value}</dd>
          </div>
        ))}
        {policyLinks.length ? (
          <div className={compRow}>
            <dt className={compLabel}>{t("checkout.frame.policies")}</dt>
            <dd className={compValueLinks}>
              {policyLinks.map((link) => (
                <LocaleLink key={link.type} href={link.href} className={compLink}>
                  {t(link.label)}
                </LocaleLink>
              ))}
            </dd>
          </div>
        ) : null}
      </dl>,
    );
  }
  if (content.authenticity.trim()) {
    add("auth", t("pdp.composition.tab.auth"), <PdpReadMoreText text={content.authenticity.trim()} {...readMore("auth")} />);
  }

  // The label column fits the longest label of the three tables, in any language.
  const labelChars = Math.max(
    0,
    ...[
      ...notesRows.map((row) => t(NOTE_LEVEL[row.level])),
      ...facts.map((fact) => fact.label),
      ...shippingRows.map((row) => row.label),
      ...(policyLinks.length ? [t("checkout.frame.policies")] : []),
    ].map((label) => label.length),
  );

  const activeIndex = Math.max(0, items.findIndex((item) => item.id === chosenTab));
  const activeTab = items[activeIndex]?.id;
  const nextTab = items[(activeIndex + 1) % items.length]?.id;

  // The tabs switch by themselves until the shopper chooses one, and wait while the pointer or the
  // keyboard is in the section. Never on phones (the accordion) or with reduced motion.
  const switching = !settled && !hovered && !focused && nextTab !== activeTab;
  useEffect(() => {
    if (!switching || !nextTab) return;
    const tabs = window.matchMedia("(min-width: 768px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!tabs.matches || reduce.matches) return;
    const id = window.setTimeout(() => setChosenTab(nextTab), TAB_TIME_MS);
    return () => window.clearTimeout(id);
  }, [switching, nextTab]);

  const chooseTab = (id: ItemId) => {
    setSettled(true);
    setChosenTab(id);
    if (id !== activeTab) setExpanded(null);
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = items.length - 1;
    const target = {
      [rtl ? "ArrowLeft" : "ArrowRight"]: activeIndex === last ? 0 : activeIndex + 1,
      [rtl ? "ArrowRight" : "ArrowLeft"]: activeIndex === 0 ? last : activeIndex - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    chooseTab(items[target]!.id);
    document.getElementById(tabId(items[target]!.id))?.focus();
  };

  const tabId = (id: ItemId) => `${idBase}-tab-${id}`;
  const panelId = (id: ItemId) => `${idBase}-panel-${id}`;

  if (!items.length && !code) return null;

  return (
    <section
      className={composition}
      aria-labelledby="composition-heading"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => setFocused(event.currentTarget.contains(event.relatedTarget))}
    >
      <div className={pageContainer}>
        <h2 className={compositionTitle} id="composition-heading">{t("pdp.composition.eyebrow")}</h2>

        {items.length ? (
          <>
            <div className={compTabs} role="tablist" aria-label={t("pdp.composition.tabs")}>
              {items.map(({ id, label }) => (
                <button
                  key={id}
                  id={tabId(id)}
                  type="button"
                  className={`${compTab} ${id === activeTab ? compTabActive : ""}`}
                  role="tab"
                  aria-selected={id === activeTab}
                  aria-controls={panelId(id)}
                  tabIndex={id === activeTab ? 0 : -1}
                  onClick={() => chooseTab(id)}
                  onKeyDown={onTabKey}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className={compPanels} style={{ "--comp-label-chars": labelChars } as CSSProperties}>
              {items.map(({ id, label, content: panel }) => (
                <div className={compItem} key={id}>
                  <h3 className={compHeading}>
                    <button
                      type="button"
                      className={compAccBtn}
                      aria-expanded={openItem === id}
                      aria-controls={panelId(id)}
                      onClick={() => {
                        setOpenItem(openItem === id ? null : id);
                        setExpanded(null);
                      }}
                    >
                      {label} <span className={compMark} aria-hidden="true" />
                    </button>
                  </h3>
                  <div
                    id={panelId(id)}
                    role="tabpanel"
                    aria-labelledby={tabId(id)}
                    className={`${compPanel} ${openItem === id ? "" : compPanelClosed} ${id === activeTab ? "" : compPanelInactive}`}
                  >
                    {panel}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {code ? <p className={compCode}>{t("pdp.composition.code", { code })}</p> : null}
      </div>
    </section>
  );
}
