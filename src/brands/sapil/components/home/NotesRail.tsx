"use client";

import { useId, type CSSProperties } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { useFragranceNotes } from "@/features/merchandising";
import { fragranceNotesPlpHref } from "@/features/merchandising/utils/visibleFragranceNoteTiles";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SectionHead, Wrap, tintValue, type SapilPastel } from "../../ui";
import { SapilLink } from "../shared/SapilLink";
import type { TextPart } from "./cmsSections";
import { HomeSection, sectionTitleProps } from "./HomeParts";
import { RAIL_HEAD_DESKTOP_ONLY, RailControls, RailFooter, useRail } from "./useRail";

/** Circle colour behind a note image (shows while it loads, or when a note has no image). */
const NOTE_TINTS: SapilPastel[] = ["pink", "sky", "lime", "butter", "lilac", "peach", "mint", "pink", "sky", "lime", "butter", "lilac"];

/** "Shop by note": round note images with the name below (as on the live Sapil site); each opens the shop filtered to it. */
export function NotesRail({ heading, title, subtitle }: { heading: string | null; title?: TextPart[]; subtitle?: string | null }) {
  const t = useSapilCopy();
  const headingId = useId();
  const { tiles, isReady } = useFragranceNotes();
  const { railRef, ...rail } = useRail<HTMLDivElement>(24);
  if (isReady && !tiles.length) return null;
  const controls = (
    <RailControls atStart={rail.atStart} atEnd={rail.atEnd} prev={rail.prev} next={rail.next} prevLabel={t("home.notesPrev")} nextLabel={t("home.notesNext")} />
  );
  return (
    <HomeSection id="notes" labelledBy={headingId}>
      <Wrap>
        <SectionHead
          as="p"
          id={headingId}
          eyebrow={heading ?? t("home.notesEyebrow")}
          {...sectionTitleProps(title, t("home.notesTitle"), t("home.notesAccent"))}
          actions={
            <div className="flex gap-[24px] items-end flex-wrap">
              <p className="text-sapil-ink-2 max-w-[46ch] mt-[12px]">{subtitle ?? t("home.notesText")}</p>
              <div className={RAIL_HEAD_DESKTOP_ONLY}>{controls}</div>
            </div>
          }
        />
        <div
          ref={railRef}
          role="group"
          aria-label={t("home.notesLabel")}
          aria-busy={!isReady}
          className="grid grid-flow-col auto-cols-[calc((100%-168px)/8)] gap-[24px] overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pt-[10px] -mt-[10px] pb-[4px] max-1100:auto-cols-[calc((100%-96px)/5)] max-900:auto-cols-[calc((100%-32px)/3)] max-900:gap-[16px] max-749:auto-cols-[42%]"
        >
          {!isReady
            ? Array.from({ length: 8 }, (_, i) => (
                <span key={i} aria-hidden="true" className="flex flex-col items-center gap-[14px]">
                  <span className="block w-full aspect-square rounded-full bg-sapil-p-sand animate-pulse" />
                  <span className="block h-[14px] w-[60%] rounded-full bg-sapil-p-sand animate-pulse" />
                </span>
              ))
            : tiles.map((tile, i) => {
                const src = resolveCatalogImageUrl(tile.imageUrl);
                return (
                  <SapilLink
                    key={tile.code || tile.fragranceFamily}
                    href={fragranceNotesPlpHref(tile.fragranceFamily)}
                    style={{ "--fc": tintValue(NOTE_TINTS[i % NOTE_TINTS.length]) } as CSSProperties}
                    className="group/n snap-start flex flex-col items-center gap-[14px] text-center rounded-[24px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sapil-ink max-900:gap-[10px]"
                  >
                    <span
                      aria-hidden="true"
                      className="relative block w-full aspect-square rounded-full overflow-hidden bg-[var(--fc)] [transition:box-shadow_.35s_var(--sapil-ease)] group-hover/n:shadow-[0_14px_30px_rgba(30,40,70,.14)]"
                    >
                      {src ? (
                        <MediaImage
                          src={src}
                          alt=""
                          fill
                          sizes="(max-width: 749px) 42vw, (max-width: 900px) 30vw, (max-width: 1100px) 19vw, 170px"
                          className="!object-cover [transition:transform_.6s_var(--sapil-ease)] group-hover/n:[transform:scale(1.06)]"
                        />
                      ) : null}
                    </span>
                    <span className="block font-sapil-sans font-[600] text-[17px] leading-[1.2] tracking-[-.01em] text-sapil-ink max-900:text-[15px]">{tile.name}</span>
                  </SapilLink>
                );
              })}
        </div>
        <RailFooter controls={controls} />
      </Wrap>
    </HomeSection>
  );
}
