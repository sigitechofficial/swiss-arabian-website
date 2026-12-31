"use client";

import { contentOr } from "@/lib/i18n/ContentLanguage";
import { useId } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";

/** A scent family card is at most 210 px wide (`notesStrip`); the optimiser serves it at 2x (C24). */
const NOTE_IMAGE_WIDTH = 420;
import { useFragranceNotes } from "@/features/merchandising";
import { fragranceNotesPlpHref } from "@/features/merchandising/utils/visibleFragranceNoteTiles";
import {
  notesArt,
  notesHead,
  notesItem,
  notesLabel,
  notesShop,
  notesStrip,
  sectionTitle as sectionTitleClass,
  headedStrip,
  headedStripControls,
} from "@/styles/landingChrome";
import { useDragStrip } from "@/lib/layout/dragScroll";
import { RailArrows } from "./RailArrows";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { pageContainer } from "@/styles/siteChrome";
import { SizedImage } from "@/components/ui/SizedImage";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { nameInLanguage } from "@/lib/i18n/nameByLanguage";

export type LandingNotesProps = {
  /** Optional CMS heading override; falls back to merchandising section title. */
  heading?: string | null;
};

export function LandingNotes({ heading }: LandingNotesProps = {}) {
  // One id per section instance: a page may show the same section twice (UAE-G880).
  const titleId = useId();
  const t = useShopCopy();
  const [stripRef, attachStrip] = useDragStrip<HTMLUListElement>();
  const { tiles, sectionTitle, isReady } = useFragranceNotes();
  const title = heading?.trim() || sectionTitle || t("merch.notes.title");
  // The card's name is printed by the page, not the picture: the family's name in the page's language
  // from the brand's list (as filters and product cards show it), else the tile's own name.
  const { fragranceFamilies } = useSiteIntegrations();
  const locale = useShopLocale();
  const familyLabel = (code: string, fallback: string) => nameInLanguage(fragranceFamilies[code], locale, fallback);

  if (!isReady || !tiles.length) return null;

  return (
    <section ref={revealOnScroll} className={notesShop} aria-labelledby={titleId}>
      <div className={`${pageContainer} ${headedStrip}`}>
        <header className={notesHead} data-reveal>
          <h2 className={`${sectionTitleClass} mt-0`} id={titleId}>
            {contentOr(heading, title)}
          </h2>
        </header>

        <ul
          className={notesStrip}
          role="list"
          tabIndex={0}
          aria-label={`${title}, scrollable`}
          ref={attachStrip}
        >
          {tiles.map((tile) => {
            const imageUrl = resolveCatalogImageUrl(tile.imageUrl);
            return (
              <li key={tile.code || tile.fragranceFamily}>
                <LocaleLink className={`${notesItem} group/note`} href={fragranceNotesPlpHref(tile.fragranceFamily)}>
                  <span className={notesArt}>
                    {imageUrl ? (
                      // A small resized picture, not the 1000 px original (C24).
                      <SizedImage src={imageUrl} alt="" width={NOTE_IMAGE_WIDTH} height={NOTE_IMAGE_WIDTH} />
                    ) : null}
                  </span>
                  <span className={notesLabel}>{familyLabel(tile.fragranceFamily, tile.name)}</span>
                </LocaleLink>
              </li>
            );
          })}
        </ul>

        <RailArrows
          railRef={stripRef}
          previousLabel={t("landing.notes.left")}
          nextLabel={t("landing.notes.right")}
          className={headedStripControls}
        />
      </div>
    </section>
  );
}
