"use client";

import { ContentText } from "@/lib/i18n/ContentLanguage";
import { useId, type CSSProperties } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { useFragranceNotes } from "@/features/merchandising";
import { fragranceNotesPlpHref } from "@/features/merchandising/utils/visibleFragranceNoteTiles";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SectionHead, Wrap, tintValue, type SapilPastel } from "../../ui";
import { ArrowIcon } from "../shared/icons";
import { SapilLink } from "../shared/SapilLink";
import type { TextPart } from "./cmsSections";
import { HomeSection, sectionTitleProps } from "./HomeParts";
import { RAIL_HEAD_DESKTOP_ONLY, RailControls, RailFooter, useRail } from "./useRail";

/** Note tile colours, in v9's order: the card background, or the circle behind a round image while it loads. */
const NOTE_TINTS: SapilPastel[] = ["pink", "sky", "lime", "butter", "lilac", "peach", "mint", "pink", "sky", "lime", "butter", "lilac"];

/** How the tiles are drawn, chosen per section in the admin. Unset means round. */
export type NoteTileStyle = "round" | "cards";

const RAIL_BASE =
  "grid grid-flow-col overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pt-[10px] -mt-[10px] pb-[4px]";
/** Round: 8 a row on desktop like the live Sapil site, a swipe row with the next note peeking on phones. */
const RAIL_ROUND =
  "auto-cols-[calc((100%-168px)/8)] gap-[24px] max-1100:auto-cols-[calc((100%-96px)/5)] max-900:auto-cols-[calc((100%-32px)/3)] max-900:gap-[16px] max-749:auto-cols-[42%]";
/** Cards: v9's tall colour cards, 4 a row. */
const RAIL_CARDS =
  "auto-cols-[calc((100%-72px)/4)] gap-[24px] max-1100:auto-cols-[calc((100%-48px)/3)] max-900:auto-cols-[calc(50%-8px)] max-900:gap-[16px]";

/** "Shop by note": the merchandised fragrance notes, as round images or colour cards; each opens the shop filtered to it. */
export function NotesRail({
  heading: _heading,
  title,
  subtitle,
  tileStyle,
}: {
  heading: string | null;
  title?: TextPart[];
  subtitle?: string | null;
  tileStyle?: NoteTileStyle | null;
}) {
  const t = useSapilCopy();
  const headingId = useId();
  const { tiles, isReady } = useFragranceNotes();
  const { railRef, ...rail } = useRail<HTMLDivElement>(24);
  if (isReady && !tiles.length) return null;
  const cards = tileStyle === "cards";
  const controls = (
    <RailControls atStart={rail.atStart} atEnd={rail.atEnd} prev={rail.prev} next={rail.next} prevLabel={t("home.notesPrev")} nextLabel={t("home.notesNext")} />
  );
  return (
    <HomeSection id="notes" labelledBy={headingId}>
      <Wrap>
        <SectionHead
          as="p"
          id={headingId}
          {...sectionTitleProps(title, t("home.notesTitle"), t("home.notesAccent"))}
          actions={
            <div className="flex gap-[24px] items-end flex-wrap">
              {/* Owner 2026-12-30: no built-in line here ("Pick a note to see every bottle…"); an admin-written one still shows. */}
              {subtitle ? (
                <p className="text-sapil-ink-2 max-w-[46ch] mt-[12px]">
                  <ContentText>{subtitle}</ContentText>
                </p>
              ) : null}
              <div className={RAIL_HEAD_DESKTOP_ONLY}>{controls}</div>
            </div>
          }
        />
        <div
          ref={railRef}
          role="group"
          aria-label={t("home.notesLabel")}
          aria-busy={!isReady}
          data-tile-style={cards ? "cards" : "round"}
          className={`${RAIL_BASE} ${cards ? RAIL_CARDS : RAIL_ROUND}`}
        >
          {!isReady
            ? Array.from({ length: cards ? 4 : 8 }, (_, i) =>
                cards ? (
                  <span key={i} aria-hidden="true" className="h-[400px] rounded-[32px] loading-shape max-900:h-[300px] max-900:rounded-[22px]" />
                ) : (
                  <span key={i} aria-hidden="true" className="flex flex-col items-center gap-[14px]">
                    <span className="block w-full aspect-square rounded-full loading-shape" />
                    <span className="block h-[14px] w-[60%] rounded-full loading-shape" />
                  </span>
                ),
              )
            : tiles.map((tile, i) => {
                const src = resolveCatalogImageUrl(tile.imageUrl);
                const style = { "--fc": tintValue(NOTE_TINTS[i % NOTE_TINTS.length]) } as CSSProperties;
                const key = tile.code || tile.fragranceFamily;
                const href = fragranceNotesPlpHref(tile.fragranceFamily);
                return cards ? (
                  <SapilLink
                    key={key}
                    href={href}
                    style={style}
                    className="group/n relative snap-start h-[400px] rounded-[32px] bg-[var(--fc)] overflow-hidden p-[24px] flex flex-col justify-end text-start [transition:transform_.45s_var(--sapil-ease)] hover:[transform:translateY(-6px)] max-900:h-[300px] max-900:rounded-[22px] max-900:p-[16px]"
                  >
                    {src ? (
                      <span aria-hidden="true" className="absolute left-[12%] right-[12%] top-[7%] bottom-[30%] [transform:scale(1.25)] [filter:drop-shadow(0_18px_20px_rgba(30,40,70,.18))] [transition:transform_.5s_var(--sapil-ease)] group-hover/n:[transform:scale(1.25)_translateY(-8px)]">
                        <MediaImage src={src} alt="" fill sizes="(max-width: 900px) 50vw, 25vw" className="!object-contain" />
                      </span>
                    ) : null}
                    <span className="relative z-[2] flex items-end justify-between gap-[12px]">
                      <span className="block font-sapil-sans font-[500] text-[20px] leading-[1.15] text-sapil-ink max-749:text-[18px]">{tile.name}</span>
                      <span
                        aria-hidden="true"
                        className="w-[56px] h-[56px] rounded-full bg-sapil-white text-sapil-accent grid place-items-center flex-none [transition:transform_.35s_var(--sapil-ease)] group-hover/n:[transform:translateX(4px)] rtl:group-hover/n:[transform:translateX(-4px)] [&_svg]:w-[22px] [&_svg]:h-[22px] rtl:[&_svg]:[transform:scaleX(-1)] max-900:w-[40px] max-900:h-[40px] max-900:[&_svg]:w-[18px] max-900:[&_svg]:h-[18px]"
                      >
                        <ArrowIcon />
                      </span>
                    </span>
                  </SapilLink>
                ) : (
                  <SapilLink
                    key={key}
                    href={href}
                    style={style}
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
