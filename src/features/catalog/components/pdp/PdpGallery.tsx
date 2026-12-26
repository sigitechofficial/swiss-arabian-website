"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { bottle } from "@/styles/landingChrome";
import {
  pdpBottle,
  pdpFloor,
  pdpStockChip,
  pdpFrame,
  pdpGlow,
  pdpMist,
  pdpMistOnStrip,
  pdpProduct,
  pdpStage,
  puffA,
  puffB,
  puffC,
  puffCore,
  puffD,
  puffE,
  puffVeil,
  galleryCounter,
  galleryFrame,
  galleryPicture,
  gallerySlide,
  gallerySlideAside,
  gallerySlideButton,
  gallerySlideShown,
  galleryTrack,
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
 * above; phones have no thumbnail column, so up to the full screen width), so the browser picks a
 * matching file from the srcset instead of the 1000px one (UAE-G367).
 */
export const PDP_HERO_SIZES = "(max-width: 767px) min(100vw, 420px), 500px";

/** How many pictures on each side of the current one are in the page. */
const NEAR = 2;

/** Where the strip stands with each picture at the reading edge; the last one stands at the end edge. */
function slideStops(track: HTMLElement): number[] {
  const slides = [...track.children] as HTMLElement[];
  const end = Math.max(0, track.scrollWidth - track.clientWidth);
  const first = slides[0]?.offsetLeft ?? 0;
  // From the reading edge, so the same in Arabic, where the offsets run to the left.
  return slides.map((slide, index) => (index === slides.length - 1 ? end : Math.min(end, Math.abs(slide.offsetLeft - first))));
}

/** Alt text per gallery image: the product name, numbered when there are several. */
export function galleryImageAlt(
  title: string,
  index: number,
  count: number,
): string {
  const name = title.trim();
  return count > 1 ? `${name} – image ${index + 1} of ${count}` : name;
}

export function PdpGallery({
  images,
  title,
  resetKey,
  outOfStock = false,
  onImageError,
}: PdpGalleryProps) {
  const t = useShopCopy();
  const [activeImage, setActiveImage] = useState(0);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  // Once the shopper swipes, the next pictures load ahead; until then only what is in view does.
  const [swiped, setSwiped] = useState(false);
  const heroSrc = images[activeImage] ?? images[0] ?? null;
  const several = images.length > 1;

  useResetOnChange(resetKey, () => {
    setActiveImage(0);
    setSwiped(false);
  });

  /** Phones: the picture that stands at the reading edge is the current one. */
  function onScroll() {
    const track = trackRef.current;
    if (!track || track.scrollWidth <= track.clientWidth) return;
    const at = Math.abs(track.scrollLeft);
    const stops = slideStops(track);
    const nearest = stops.reduce((best, stop, index) => (Math.abs(stop - at) < Math.abs(stops[best]! - at) ? index : best), 0);
    setSwiped(true);
    setActiveImage(nearest);
  }

  function goTo(index: number, behavior: ScrollBehavior = "smooth") {
    const track = trackRef.current;
    const stop = track ? slideStops(track)[index] : undefined;
    if (!track || stop === undefined) return;
    const back = getComputedStyle(track).direction === "rtl" ? -1 : 1;
    track.scrollTo?.({ left: back * stop, behavior });
  }

  // Another product starts at its first picture.
  useEffect(() => {
    trackRef.current?.scrollTo?.({ left: 0, behavior: "instant" });
  }, [resetKey]);

  // A phone turned on its side shows one picture without a strip; turned back, the strip starts again
  // at the picture the shopper had.
  const keepPlace = useEffectEvent(() => goTo(activeImage, "instant"));
  useEffect(() => {
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      keepPlace();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const thumb = thumbsRef.current?.querySelector<HTMLElement>(
      `[data-thumb-index="${activeImage}"]`,
    );
    thumb?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "smooth",
    });
  }, [activeImage]);

  return (
    <div className={pdpStage}>
      {images.length > 1 ? (
        <div className={thumbsCol}>
          <div
            ref={thumbsRef}
            className={thumbs}
            role="tablist"
            aria-label={t("pdp.gallery.images")}
          >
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
            onClick={() =>
              setActiveImage((current) => (current + 1) % images.length)
            }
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
        <div className={several ? galleryFrame : pdpFrame}>
          {heroSrc ? (
            <ul ref={trackRef} className={several ? galleryTrack : "contents"} role="list" onScroll={onScroll}>
              {images.map((src, index) => {
                const alt = galleryImageAlt(title, index, images.length);
                const shown = index === activeImage;
                return (
                  <li
                    key={src}
                    className={several ? `${gallerySlide} ${shown ? gallerySlideShown : gallerySlideAside}` : "contents"}
                  >
                    <div className={several ? galleryPicture : "contents"}>
                      {/* Only the pictures beside the current one; the rest wait until the shopper is near. */}
                      {Math.abs(index - activeImage) <= NEAR ? (
                        <MediaImage
                          className={pdpBottle}
                          src={src}
                          alt={alt}
                          width={1000}
                          height={1000}
                          sizes={PDP_HERO_SIZES}
                          loading={shown || swiped ? "eager" : "lazy"}
                          fetchPriority={index === 0 && shown ? "high" : undefined}
                          onError={() => onImageError(src)}
                        />
                      ) : null}
                    </div>
                    {several ? (
                      <button
                        type="button"
                        className={gallerySlideButton}
                        aria-label={alt}
                        aria-current={shown ? "true" : undefined}
                        onClick={() => goTo(index)}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            // On phones it stands on the frame's own ground, which the breadcrumb row joins (pdpCrumbs).
            <span className={`${bottle} max-[767px]:bg-none!`} aria-hidden="true" />
          )}
        </div>
        {outOfStock ? (
          <span className={pdpStockChip}>
            {t("cart.unavailable.OUT_OF_STOCK")}
          </span>
        ) : null}
        <div className={pdpFloor} aria-hidden="true" />
        <div className={several ? `${pdpMist} ${pdpMistOnStrip}` : pdpMist} aria-hidden="true">
          <span className={puffA} />
          <span className={puffB} />
          <span className={puffC} />
          <span className={puffD} />
          <span className={puffE} />
          <span className={puffCore} />
          <span className={puffVeil} />
        </div>
        {several ? (
          // The pictures' own names say "image 2 of 15" to a screen reader.
          <span className={galleryCounter} aria-hidden="true">
            <bdi dir="ltr">{`${activeImage + 1} / ${images.length}`}</bdi>
          </span>
        ) : null}
      </div>
    </div>
  );
}
