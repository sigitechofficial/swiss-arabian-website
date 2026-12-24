"use client";

import { ContentText, contentOr } from "@/lib/i18n/ContentLanguage";
import { useId } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { MediaImage } from "@/components/ui/MediaImage";
import { titleWords } from "@/lib/i18n/wordCase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { chromeNavLinks, useNavigation } from "@/features/navigation";
import { useMarket } from "@/providers/MarketProvider";
import {
  collectionArt,
  collectionArtWhole,
  collectionBody,
  collectionBodyArtwork,
  collectionCard,
  collectionCardArtwork,
  collectionGrid,
  collectionGridArtwork,
  collectionTitle,
  collectionsSection,
  homeSectionSpace,
  lead,
  linkUnderline,
  linkUnderlineLight,
  sectionHead,
  sectionTitle,
} from "@/styles/landingChrome";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { pageContainer } from "@/styles/siteChrome";

export type LandingCollectionItem = {
  id: string;
  href: string;
  label: string;
  image?: string | null;
  ctaLabel?: string | null;
  /** The picture already shows the title: show it whole, title for screen readers only (UAE C83). */
  textInImage?: boolean;
};

export type LandingCollectionsProps = {
  heading?: string | null;
  subtitle?: string | null;
  items?: LandingCollectionItem[];
  variant?: "grid" | "carousel";
  exploreLabel?: string | null;
};

export function LandingCollections({
  heading,
  subtitle,
  items: itemsProp,
  variant = "grid",
  exploreLabel,
}: LandingCollectionsProps = {}) {
  // One id per section instance: a page may show the same section twice (UAE-G880).
  const titleId = useId();
  const copy = useShopCopy();
  const { marketId } = useMarket();
  const { chromeItems, isLoading } = useNavigation(marketId || undefined);
  const doors = chromeNavLinks(chromeItems);
  const fromCms = itemsProp !== undefined;

  const items: LandingCollectionItem[] = fromCms
    ? itemsProp
    : doors.map((door) => ({
        id: door.href,
        href: door.href,
        label: door.label,
        image: door.image ?? null,
      }));

  const title = heading?.trim() || copy("shopByCategories");
  const leadText = subtitle?.trim() || (fromCms ? null : copy("enterTheHouse"));
  const ctaDefault = exploreLabel?.trim() || copy("explore");
  // Artwork tiles keep the picture's shape; the fixed-height grid would crop their printed words.
  const artwork = items.some((item) => item.textInImage && item.image);
  const listClass =
    variant === "carousel"
      ? "flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      : artwork
        ? collectionGridArtwork
        : collectionGrid;
  const cardClassFor = (item: LandingCollectionItem) => {
    const base = item.textInImage && item.image ? collectionCardArtwork : collectionCard;
    return variant === "carousel" ? `${base} min-w-[220px] shrink-0 snap-start` : base;
  };

  return (
    <section
      ref={revealOnScroll}
      className={`${collectionsSection} ${homeSectionSpace}`}
      aria-labelledby={titleId}
      aria-busy={!fromCms && isLoading && items.length === 0}
    >
      <div className={pageContainer}>
        <header className={sectionHead} data-reveal>
          <h2 className={sectionTitle} id={titleId}>
            {contentOr(heading, title)}
          </h2>
          {leadText ? <p className={lead}>{contentOr(subtitle, leadText)}</p> : null}
        </header>

        <div className={listClass} data-reveal={variant === "carousel" ? "row" : "items"}>
          {!fromCms && isLoading && items.length === 0
            ? Array.from({ length: 4 }, (_, index) => (
                <span
                  key={index}
                  className={`${collectionCard} block h-40 loading-shape`}
                />
              ))
            : items.map((item) => {
                const wordsInPicture = Boolean(item.textInImage && item.image);
                return (
                  <LocaleLink key={item.id} className={cardClassFor(item)} href={item.href}>
                    {item.image ? (
                      <MediaImage
                        src={item.image}
                        alt=""
                        className={wordsInPicture ? collectionArtWhole : collectionArt}
                        fill
                        sizes={
                          wordsInPicture
                            ? "(max-width: 1100px) 50vw, 25vw"
                            : // 4 tiles across (art is scaled up ~1.4x), 2 on tablets, 1 on phones.
                              "(max-width: 480px) 100vw, (max-width: 1100px) 50vw, 35vw"
                        }
                        loading="lazy"
                      />
                    ) : null}
                    <span className={wordsInPicture ? collectionBodyArtwork : collectionBody}>
                      {/* The picture already says it: the name is for screen readers only. */}
                      <span className={wordsInPicture ? "sr-only" : collectionTitle}>{fromCms ? <ContentText>{titleWords(item.label)}</ContentText> : titleWords(item.label)}</span>
                      <span className={`${linkUnderline} ${linkUnderlineLight}`}>
                        {contentOr(item.ctaLabel, contentOr(exploreLabel, ctaDefault))}
                      </span>
                    </span>
                  </LocaleLink>
                );
              })}
        </div>
      </div>
    </section>
  );
}
