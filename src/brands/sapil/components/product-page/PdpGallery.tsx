"use client";

import { useRef, useState } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { cx, tintStyle, type SapilTint } from "../../ui/shared";

/** Bottle shots sit on the tile, zoomed; photographs (3rd image on) fill it (v9 `.g-main img.photo`). */
function isPhoto(index: number, src: string): boolean {
  return index > 1 || /lifestyle|\.jpe?g(\?|$)/i.test(src);
}

/**
 * v9 `.gallery`: the main image on the product's tile (sticky beside the buy
 * box on desktop) and square thumbnails. The first image is the page's LCP.
 */
export function PdpGallery({
  images,
  name,
  tile,
  resetKey,
  onImageError,
}: {
  images: string[];
  name: string;
  tile: SapilTint;
  resetKey: string;
  onImageError: (src: string) => void;
}) {
  const t = useSapilCopy();
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);
  useResetOnChange(resetKey, () => {
    setIndex(0);
    track.current?.scrollTo({ left: 0 });
  });
  /** Phone strip: the slide in view is the current image (RTL scrolls to negative left). */
  const onSwipe = () => {
    if (frame.current != null) return;
    frame.current = window.requestAnimationFrame(() => {
      frame.current = null;
      const el = track.current;
      if (!el || !el.clientWidth) return;
      setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
    });
  };
  const goTo = (i: number) => {
    setIndex(i);
    const slide = track.current?.children[i] as HTMLElement | undefined;
    slide?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
  };
  const imageClass = (i: number, src: string) =>
    isPhoto(i, src)
      ? "object-cover"
      : "object-contain [transform:scale(1.15)] [filter:drop-shadow(0_26px_30px_rgba(30,40,70,.18))]";
  const current = Math.min(index, Math.max(0, images.length - 1));
  const main = images[current];

  return (
    <div
      data-sapil="gallery"
      // The size Swiss Arabian's product image has (owner 2026-12-24: "too big"): a square no
      // larger than min(62svh, 500px), centred, thumbnails under it at its width (pdpChrome
      // --bottle-h). Phones: full width, square, as Swiss Arabian's.
      className="sticky top-[96px] mx-auto flex w-full max-w-[min(62svh,500px)] flex-col gap-[14px] max-900:static max-749:max-w-none"
      aria-label={t("product.gallery")}
      role="group"
    >
      {/* Phones: every image in a swipe strip, with dots over it as the "more images" hint. */}
      <div className="relative hidden max-749:block">
        <div
          ref={track}
          onScroll={onSwipe}
          className="flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain rounded-[24px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, i) => (
            <div
              key={src}
              style={tintStyle("--sapil-tile", tile)}
              className="relative shrink-0 w-full aspect-square bg-sapil-tile overflow-clip snap-start [scroll-snap-stop:always]"
              aria-hidden={i === current ? undefined : true}
            >
              <MediaImage
                src={src}
                alt={t("product.imageAlt", { name })}
                fill
                sizes="100vw"
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined}
                onError={() => onImageError(src)}
                className={imageClass(i, src)}
              />
            </div>
          ))}
        </div>
        {images.length > 1 ? (
          <div className="absolute bottom-[14px] inset-x-0 flex justify-center pointer-events-none">
            <div className="flex items-center gap-[2px] rounded-full bg-[rgba(255,253,250,.78)] px-[6px] py-[4px] shadow-sapil pointer-events-auto">
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-label={t("product.imageN", { n: i + 1 })}
                  aria-current={i === current ? "true" : undefined}
                  onClick={() => goTo(i)}
                  className="grid place-items-center w-[22px] h-[22px] group/dot"
                >
                  <span
                    aria-hidden="true"
                    className={cx(
                      "block h-[7px] rounded-full [transition:width_.25s_var(--sapil-ease),background_.25s]",
                      i === current ? "w-[18px] bg-sapil-ink" : "w-[7px] bg-[rgba(30,30,40,.3)]",
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
      <div
        style={tintStyle("--sapil-tile", tile)}
        className="relative aspect-square rounded-[32px] bg-sapil-tile overflow-hidden grid place-items-center max-900:rounded-[24px] max-749:hidden"
      >
        {main ? (
          <MediaImage
            key={main}
            src={main}
            alt={t("product.imageAlt", { name })}
            fill
            sizes="(max-width: 749px) 100vw, 500px"
            loading="eager"
            fetchPriority={current === 0 ? "high" : undefined}
            onError={() => onImageError(main)}
            className={imageClass(current, main)}
          />
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="flex gap-[10px] flex-wrap max-749:hidden">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              aria-pressed={i === current}
              aria-label={t("product.imageN", { n: i + 1 })}
              onClick={() => setIndex(i)}
              style={tintStyle("--sapil-tile", tile)}
              className="relative w-[84px] h-[84px] rounded-[16px] bg-sapil-tile overflow-hidden opacity-[.65] [transition:opacity_.2s,box-shadow_.2s] hover:opacity-100 hover:shadow-[0_0_0_2px_var(--sapil-ink)] aria-pressed:opacity-100 aria-pressed:shadow-[0_0_0_2px_var(--sapil-ink)] max-900:w-[64px] max-900:h-[64px] max-900:rounded-[12px]"
            >
              <MediaImage src={src} alt={t("product.imageAlt", { name })} fill sizes="84px" className="object-cover" onError={() => onImageError(src)} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
