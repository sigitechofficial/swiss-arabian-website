"use client";

import { useId, useState, type ReactNode } from "react";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { pageContainer } from "@/styles/siteChrome";
import {
  compAccBtn,
  compCode,
  compColumns,
  compColumnsStory,
  compDetails,
  compGroup,
  compGroupTall,
  compGroups,
  compHeading,
  compHeadingText,
  compItem,
  compMark,
  compPanel,
  compPanelClosed,
  composition,
  compositionIntro,
  compositionTitle,
  notes,
  notesLevel,
  notesNames,
  notesRow,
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

/**
 * Story lengths (characters) at which another arrangement leaves the least empty space on laptops:
 * a short story has room for the notes under it; a long one for shipping and the like; a very long
 * one fills its column by itself.
 */
const LONG_STORY = 320;
const VERY_LONG_STORY = 850;

type ItemId = "story" | "notes" | "details" | "more" | "wear" | "ship" | "auth";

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
  /** Website-visible fields without a layout of their own (`moreDetailsFields`): the "More details" part. */
  moreDetails?: readonly StorefrontMetafield[];
};

/** The product's own SKU; none when the store has none (never made up, UAE-G219). */
function productCode(product: CatalogProduct): string | null {
  return product.sku?.trim() || null;
}

/**
 * One part of the composition: a plain heading with its text on laptops, an accordion item below
 * (closed at first). The panel is in the page either way; only CSS keeps a closed one out of sight,
 * so the server's HTML is the page the shopper gets at every width (UAE-G864).
 */
function CompItem({
  label,
  open,
  onToggle,
  children,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const panelId = useId();
  return (
    <div className={compItem}>
      <h3 className={compHeading}>
        <button type="button" className={compAccBtn} aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
          {label} <span className={compMark} aria-hidden="true" />
        </button>
        <span className={compHeadingText}>{label}</span>
      </h3>
      <div id={panelId} className={open ? compPanel : `${compPanel} ${compPanelClosed}`}>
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
  const code = productCode(product);

  // Below laptops one part is open at a time; another product starts with all of them closed.
  const [openItem, setOpenItem] = useState<ItemId | null>(null);
  const [lastResetKey, setLastResetKey] = useState(resetKey);
  if (lastResetKey !== resetKey) {
    setLastResetKey(resetKey);
    setOpenItem(null);
  }

  const item = (id: ItemId, label: string, children: ReactNode) => (
    <CompItem
      key={id}
      label={label}
      open={openItem === id}
      onToggle={() => setOpenItem((current) => (current === id ? null : id))}
    >
      {children}
    </CompItem>
  );

  // The product's own facts only: no house-wide "Origin" (UAE-G363), no invented collection (UAE-G216).
  const facts = [
    { label: t("pdp.composition.family"), value: metafields?.fragrance_family_text?.trim() },
    { label: t("pdp.composition.perfumer"), value: metafields?.perfumer?.trim() },
    { label: t("pdp.composition.format"), value: formatLabel.trim() },
    { label: t("pdp.composition.collection"), value: collectionName?.trim(), valueClass: "capitalize" },
  ].filter((fact) => fact.value);

  // A part with nothing to say is not shown: no empty "How to wear" or "Authenticity", no story
  // heading without a story (UAE-G216).
  const storyText = content.story.trim();
  const story = storyText ? item("story", t("pdp.composition.tab.story"), <p className={compositionIntro}>{storyText}</p>) : null;

  const notesItem = showNotes
    ? item(
        "notes",
        notesHeading,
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
        </>,
      )
    : null;

  const details =
    facts.length || code ? (
      <div key="details" className={compDetails}>
        {facts.length
          ? item(
              "details",
              t("pdp.composition.tab.details"),
              <dl className={specs}>
                {facts.map((fact) => (
                  <div className={specsRow} key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd className={fact.valueClass}>{fact.value}</dd>
                  </div>
                ))}
              </dl>,
            )
          : null}
        {code ? <p className={compCode}>{t("pdp.composition.code", { code })}</p> : null}
      </div>
    ) : null;

  const rest = [
    moreDetails.length
      ? item(
          "more",
          t("moreDetails.title"),
          <ProductMoreDetails fields={moreDetails} words={moreDetailsWords} classes={SHOP_MORE_DETAILS_CLASSES} />,
        )
      : null,
    content.wear.trim() ? item("wear", t("pdp.composition.tab.wear"), <p>{content.wear}</p>) : null,
    shippingCopy ? item("ship", t("pdp.composition.tab.ship"), <p>{shippingCopy}</p>) : null,
    content.authenticity.trim()
      ? item("auth", t("pdp.composition.tab.auth"), <p>{content.authenticity}</p>)
      : null,
  ].filter(Boolean);

  // Laptops: two columns, in reading order. The notes and details stand beside the story; under a
  // short story (or without one) the notes come first in its column. The rest goes under the story,
  // or under the details when the story's column is full or there are no notes. The tall group spans
  // both rows; the others fall into place around it.
  const longStory = storyText.length >= LONG_STORY;
  const notesBeside = Boolean(notesItem) && longStory;
  const restUnderStory = notesBeside && storyText.length < VERY_LONG_STORY;
  const lead = notesBeside ? [story] : [story, notesItem].filter(Boolean);
  const beside = notesBeside ? [notesItem, details] : [details].filter(Boolean);

  if (!lead.length && !beside.length && !rest.length) return null;

  return (
    <section className={composition} aria-labelledby="composition-heading">
      <div className={pageContainer}>
        <h2 className={compositionTitle} id="composition-heading">{t("pdp.composition.eyebrow")}</h2>

        <div className={`${compGroups} ${longStory && !notesItem ? compColumnsStory : compColumns}`}>
          {lead.length ? <div className={restUnderStory ? compGroup : compGroupTall}>{lead}</div> : null}
          {beside.length ? <div className={restUnderStory ? compGroupTall : compGroup}>{beside}</div> : null}
          {rest.length ? <div className={compGroup}>{rest}</div> : null}
        </div>
      </div>
    </section>
  );
}
