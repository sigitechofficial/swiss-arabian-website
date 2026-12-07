"use client";

import { useEffect, useRef, useState } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { bottle } from "@/styles/landingChrome";
import {
  pdpBottle,
  pdpFloor,
  pdpStockChip,
  pdpFrame,
  pdpGlow,
  pdpMist,
  pdpProduct,
  pdpStage,
  puffA,
  puffB,
  puffC,
  puffCore,
  puffD,
  puffE,
  puffVeil,
  thumb,
  thumbActive,
  thumbImg,
  thumbs,
  thumbsCol,
  thumbsNext,
} from "@/styles/pdpChrome";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { MediaImage } from "@/components/ui/MediaImage";

type PdpGalleryProps = {
  images: string[];
  title: string;
  resetKey: string;
  outOfStock?: boolean;
  onImageError: (src: string) => void;
};

/**
 * The hero bottle's drawn width (pdpChrome: `--bottle-h`, at most 420px on phones and 500px
 * above, and never wider than the screen less the thumbnail column), so the browser picks a
 * matching file from the srcset instead of the 1000px one (UAE-G367).
 */
export const PDP_HERO_SIZES = "(max-width: 488px) calc(100vw - 4.25rem), (max-width: 767px) 420px, 500px";

/** Alt text per gallery image: the product name, numbered when there are several. */
export function galleryImageAlt(title: string, index: number, count: number): string {
  const name = title.trim();
  return count > 1 ? `${name} – image ${index + 1} of ${count}` : name;
}

export function PdpGallery({ images, title, resetKey, outOfStock = false, onImageError }: PdpGalleryProps) {
  const t = useShopCopy();
  const [activeImage, setActiveImage] = useState(0);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const heroSrc = images[activeImage] ?? images[0] ?? null;

  useResetOnChange(resetKey, () => setActiveImage(0));

  useEffect(() => {
    const thumb = thumbsRef.current?.querySelector<HTMLElement>(
      `[data-thumb-index="${activeImage}"]`,
    );
    thumb?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [activeImage]);

  return (
    <div className={pdpStage}>
      {images.length > 1 ? (
        <div className={thumbsCol}>
          <div ref={thumbsRef} className={thumbs} role="tablist" aria-label={t("pdp.gallery.images")}>
            {images.map((src, index) => (
              <button
                key={src}
                type="button"
                data-thumb-index={index}
                className={`${thumb} ${index === activeImage ? thumbActive : ""}`}
                role="tab"
                aria-selected={index === activeImage}
                onClick={() => setActiveImage(index)}
              >
                <MediaImage
                  className={thumbImg}
                  src={src}
                  alt={galleryImageAlt(title, index, images.length)}
                  width={160}
                  height={160}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            className={thumbsNext}
            aria-label={t("pdp.gallery.next")}
            onClick={() => setActiveImage((current) => (current + 1) % images.length)}
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M5 7.5 10 12.5 15 7.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      ) : null}

      <div className={pdpProduct}>
        <div className={pdpGlow} aria-hidden="true" />
        <div className={pdpFrame}>
          {heroSrc ? (
            <MediaImage
              key={heroSrc}
              className={pdpBottle}
              src={heroSrc}
              alt={galleryImageAlt(title, activeImage, images.length)}
              width={1000}
              height={1000}
              sizes={PDP_HERO_SIZES}
              loading="eager"
              fetchPriority={activeImage === 0 ? "high" : undefined}
              onError={() => onImageError(heroSrc)}
            />
          ) : (
            <span className={bottle} aria-hidden="true" />
          )}
        </div>
        {outOfStock ? <span className={pdpStockChip}>{t("cart.unavailable.OUT_OF_STOCK")}</span> : null}
        <div className={pdpFloor} aria-hidden="true" />
        <div className={pdpMist} aria-hidden="true">
          <span className={puffA} />
          <span className={puffB} />
          <span className={puffC} />
          <span className={puffD} />
          <span className={puffE} />
          <span className={puffCore} />
          <span className={puffVeil} />
        </div>
      </div>
    </div>
  );
}
