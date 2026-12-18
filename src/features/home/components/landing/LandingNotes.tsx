"use client";

import { contentOr } from "@/lib/i18n/ContentLanguage";
import { useId, useRef } from "react";
import { scrollStrip } from "@/lib/layout/stripScroll";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { optimizedImageUrl } from "@/lib/images/optimizedImageUrl";

/** The note circle is at most 128 px wide (`notesStrip`); the optimiser serves it at 2x (C24). */
const NOTE_IMAGE_WIDTH = 128;
import { useFragranceNotes } from "@/features/merchandising";
import { fragranceNotesPlpHref } from "@/features/merchandising/utils/visibleFragranceNoteTiles";
import {
  arrowOutline,
  notesArt,
  notesHead,
  notesItem,
  notesLabel,
  notesShop,
  notesStrip,
  sectionTitle as sectionTitleClass,
  stripArrows,
  stripControls,
} from "@/styles/landingChrome";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { pageContainer, visuallyHidden } from "@/styles/siteChrome";

export type LandingNotesProps = {
  /** Optional CMS heading override; falls back to merchandising section title. */
  heading?: string | null;
};

export function LandingNotes({ heading }: LandingNotesProps = {}) {
  // One id per section instance: a page may show the same section twice (UAE-G880).
  const titleId = useId();
  const t = useShopCopy();
  const stripRef = useRef<HTMLUListElement>(null);
  const { tiles, sectionTitle, isReady } = useFragranceNotes();
  const title = heading?.trim() || sectionTitle || t("merch.notes.title");

  // Towards later / earlier items in either reading direction (UAE-G872).
  const scrollBy = (direction: 1 | -1) => scrollStrip(stripRef.current, direction, 160);

  if (!isReady || !tiles.length) return null;

  return (
    <section ref={revealOnScroll} className={notesShop} aria-labelledby={titleId}>
      <div className={pageContainer}>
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
          ref={stripRef}
        >
          {tiles.map((tile) => {
            const imageUrl = resolveCatalogImageUrl(tile.imageUrl);
            return (
              <li key={tile.code || tile.fragranceFamily}>
                <LocaleLink className={`${notesItem} group/note`} href={fragranceNotesPlpHref(tile.fragranceFamily)}>
                  <span className={notesArt}>
                    {imageUrl ? (
                      // A small resized picture, not the 1000 px original (C24).
                      <img
                        src={optimizedImageUrl(imageUrl, NOTE_IMAGE_WIDTH)}
                        alt=""
                        width={NOTE_IMAGE_WIDTH}
                        height={NOTE_IMAGE_WIDTH}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : null}
                  </span>
                  <span className={notesLabel}>{tile.name}</span>
                </LocaleLink>
              </li>
            );
          })}
        </ul>

        <div className={stripControls}>
          <div className={stripArrows}>
            <button
              className={arrowOutline}
              type="button"
              onClick={() => scrollBy(-1)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="M15 5l-7 7 7 7" />
              </svg>
              <span className={visuallyHidden}>{t("landing.notes.left")}</span>
            </button>
            <button
              className={arrowOutline}
              type="button"
              onClick={() => scrollBy(1)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
              <span className={visuallyHidden}>{t("landing.notes.right")}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
