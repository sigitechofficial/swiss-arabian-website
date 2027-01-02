"use client";

import { ChevronIcon } from "../../ui/shared";
import { ContentText } from "@/lib/i18n/ContentLanguage";
import { useId, type CSSProperties } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SectionHead, Wrap, cx } from "../../ui";
import { SCENE_PHOTO, useBottlePhotos } from "../shared/bottlePhotos";
import { SapilLink } from "../shared/SapilLink";
import { useSapilPrice } from "../shared/useSapilPrice";
import type { CollectionCard, TextPart } from "./cmsSections";
import { HomeSection, sectionTitleProps } from "./HomeParts";
import { RAIL_HEAD_DESKTOP_ONLY, RailControls, useRail } from "./useRail";

const IMG = [
  "z-[2] [transform:translateX(-50%)]",
  "[transform:translateX(-100%)_scale(.72)] origin-bottom-right group-hover/cc:[transform:translateX(-104%)_scale(.74)_rotate(-5deg)]",
  "[transform:translateX(0)_scale(.72)] origin-bottom-left group-hover/cc:[transform:translateX(4%)_scale(.74)_rotate(5deg)]",
];

/** Three bottles, or one photo when the store only has photos with a background. */
function CardPhotos({ images }: { images: CollectionCard["images"] }) {
  const t = useSapilCopy();
  const photos = images.flatMap((im) => {
    const src = resolveCatalogImageUrl(im.url);
    return src ? [{ src, alt: t("product.imageAlt", { name: im.name }) }] : [];
  });
  const { mode, shown, readPhoto } = useBottlePhotos(photos, (photo) => photo.src);
  if (mode === "scene") {
    return shown.map(({ src, alt }) => (
      <span key={src} className={SCENE_PHOTO}>
        <MediaImage src={src} alt={alt} fill sizes="320px" className="object-cover" />
      </span>
    ));
  }
  return shown.map(({ src, alt }, i) => (
    <span
      key={`${src}-${i}`}
      className={cx(
        "absolute bottom-0 left-1/2 h-[92%] aspect-square [filter:drop-shadow(0_20px_20px_rgba(22,20,15,.18))] [transition:transform_.6s_var(--sapil-ease)]",
        mode === "pending" && "opacity-0",
        IMG[i],
      )}
    >
      <MediaImage {...readPhoto(src)} src={src} alt={alt} fill sizes="200px" className="!object-contain" />
    </span>
  ));
}

/** v9 collection "scroll story" cards: count, from-price, three bottles, name and line. */
export function CollectionsStory({
  heading: _heading,
  title,
  text: _text,
  cards,
}: {
  heading: string | null;
  /** CMS title (emphasis in the serif); empty keeps the built-in title */
  title?: TextPart[];
  /** The admin's subtitle: not shown (owner 2026-12-30). */
  text: string | null;
  cards: CollectionCard[];
}) {
  const t = useSapilCopy();
  const price = useSapilPrice();
  const headingId = useId();
  const { railRef, ...rail } = useRail<HTMLDivElement>(22);
  const controls = (
    <RailControls
      atStart={rail.atStart}
      atEnd={rail.atEnd}
      prev={rail.prev}
      next={rail.next}
      prevLabel={t("home.collectionsPrev")}
      nextLabel={t("home.collectionsNext")}
    />
  );
  return (
    <HomeSection id="collections" labelledBy={headingId}>
      <Wrap>
        <SectionHead
          as="p"
          id={headingId}
          {...sectionTitleProps(title, t("home.collectionsTitle"), t("home.collectionsAccent"))}
          actions={
            // No subtitle (owner 2026-12-30: "One gallery, many rooms" removed) and no arrows on phones.
            <div className={RAIL_HEAD_DESKTOP_ONLY}>{controls}</div>
          }
        />
      </Wrap>
      <div
        ref={railRef}
        className="flex gap-[22px] overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pt-[12px] pb-[8px] px-[max(var(--sapil-gut),calc((100vw-var(--sapil-wrap))/2+var(--sapil-gut)))] scroll-px-[max(var(--sapil-gut),calc((100vw-var(--sapil-wrap))/2+var(--sapil-gut)))] max-900:gap-[14px]"
      >
        {cards.map((c) => {
          return (
            <SapilLink
              key={c.id}
              href={c.href}
              // Brand beige for every collection (guidelines 2026-12-30), not a pastel each.
              style={{ "--c": "var(--sapil-beige)" } as CSSProperties}
              className="group/cc flex-[0_0_clamp(270px,28vw,400px)] h-[clamp(380px,60vh,540px)] rounded-[32px] bg-[var(--c)] relative overflow-hidden p-[26px] flex flex-col justify-between text-start snap-start [transition:transform_.5s_var(--sapil-ease)] hover:[transform:translateY(-8px)] max-900:flex-[0_0_80vw] max-900:h-[440px] max-900:rounded-[24px] max-900:p-[22px]"
            >
              <span className="flex justify-between text-[13px] text-sapil-muted">
                {/* No "N fragrances" (owner 2026-12-30: no stats); the from-price stays. */}
                <span>{c.fromPrice != null && c.currency ? t("home.fromPrice", { price: price(c.fromPrice, c.currency) }) : null}</span>
              </span>
              <span aria-hidden="true" className="absolute left-[12%] right-[12%] top-[16%] bottom-[30%]">
                <CardPhotos images={c.images} />
              </span>
              <span className="relative z-[2]">
                <span className="block font-sapil-display text-[18px] leading-[1.15] font-[500] max-749:text-[16px] pe-[60px]"><ContentText>{c.title}</ContentText></span>
                {c.text ? <span className="block text-sapil-muted text-[14px] mt-[8px] pe-[56px]"><ContentText>{c.text}</ContentText></span> : null}
              </span>
              <span
                aria-hidden="true"
                className="absolute end-[22px] bottom-[22px] w-[44px] h-[44px] rounded-full bg-sapil-white text-sapil-ink grid place-items-center z-[2] [&_svg]:w-[18px] [&_svg]:h-[18px] [transition:transform_.4s_var(--sapil-ease)] group-hover/cc:[transform:translateX(3px)] rtl:[transform:scaleX(-1)] rtl:group-hover/cc:[transform:scaleX(-1)_translateX(3px)]"
              >
                <ChevronIcon dir="right" />
              </span>
            </SapilLink>
          );
        })}
      </div>
      <Wrap>
      </Wrap>
    </HomeSection>
  );
}
