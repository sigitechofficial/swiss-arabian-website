"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { getImageProps } from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { isOptimizableImageSrc } from "@/lib/images/remoteImagePatterns";
import type { CatalogBannerSlide } from "../../api/catalog.service";
import {
  bannerSlideshow,
  bannerSlideshowArrow,
  bannerSlideshowDot,
  bannerSlideshowDots,
  bannerSlideshowPause,
  bannerSlideshowSlide,
  bannerSlideshowTrack,
} from "../../catalogChrome";

/** Breakpoints of the banner art (admin "Banners" card): phone < 768 ≤ tablet < 1280 ≤ desktop. */
export const BANNER_PHONE_MEDIA = "(max-width: 767px)";
export const BANNER_TABLET_MEDIA = "(max-width: 1279px)";
const AUTO_ADVANCE_MS = 6000;

/**
 * Resized `srcSet` for a banner when the optimiser can serve it and its pixel size is known
 * (needed for the aspect ratio). Otherwise the original file.
 */
export function bannerSource(
  src: string,
  width: number | null | undefined,
  height: number | null | undefined,
  sizes: string,
) {
  if (!width || !height || !isOptimizableImageSrc(src)) {
    return { src, srcSet: undefined as string | undefined, sizes: undefined as string | undefined };
  }
  const { props } = getImageProps({ src, alt: "", width, height, sizes });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
}

/**
 * One slide's art for each screen. A screen without its own art shows the desktop art (the
 * admin's rule): the phone source is set to desktop when only tablet art exists, so a phone
 * never gets the tablet shape by accident.
 */
export function BannerPicture({
  slide,
  alt,
  sizes,
  eager,
  pictureClassName,
  imgClassName,
}: {
  slide: CatalogBannerSlide;
  alt: string;
  sizes: string;
  eager: boolean;
  pictureClassName?: string;
  imgClassName?: string;
}) {
  const desktop = bannerSource(slide.image, slide.imageWidth, slide.imageHeight, sizes);
  const tablet = slide.imageTablet
    ? bannerSource(slide.imageTablet, slide.imageTabletWidth, slide.imageTabletHeight, sizes)
    : null;
  const mobile = slide.imageMobile
    ? bannerSource(slide.imageMobile, slide.imageMobileWidth, slide.imageMobileHeight, sizes)
    : tablet
      ? desktop
      : null;
  const mobileSize = slide.imageMobile
    ? { width: slide.imageMobileWidth, height: slide.imageMobileHeight }
    : { width: slide.imageWidth, height: slide.imageHeight };
  return (
    <picture className={pictureClassName}>
      {mobile ? (
        <source
          media={BANNER_PHONE_MEDIA}
          srcSet={mobile.srcSet ?? mobile.src}
          sizes={mobile.sizes}
          width={mobileSize.width ?? undefined}
          height={mobileSize.height ?? undefined}
        />
      ) : null}
      {tablet ? (
        <source
          media={BANNER_TABLET_MEDIA}
          srcSet={tablet.srcSet ?? tablet.src}
          sizes={tablet.sizes}
          width={slide.imageTabletWidth ?? undefined}
          height={slide.imageTabletHeight ?? undefined}
        />
      ) : null}
      <img
        className={imgClassName}
        src={desktop.src}
        srcSet={desktop.srcSet}
        sizes={desktop.sizes}
        alt={alt}
        width={slide.imageWidth ?? undefined}
        height={slide.imageHeight ?? undefined}
        fetchPriority={eager ? "high" : undefined}
        loading={eager ? "eager" : "lazy"}
        decoding={eager ? undefined : "async"}
      />
    </picture>
  );
}

function SlideLink({ href, children }: { href: string | null; children: ReactNode }) {
  if (!href) return <>{children}</>;
  if (href.startsWith("/")) {
    return (
      <LocaleLink href={href} className="block h-full">
        {children}
      </LocaleLink>
    );
  }
  return (
    <a href={href} className="block h-full" rel="noopener">
      {children}
    </a>
  );
}

/**
 * The collection banners: one slide as a picture, two or more as a slideshow (swipe, arrows,
 * dots). It moves on by itself only while nobody hovers, focuses or touches it, the page is in
 * view and the shopper has not asked for reduced motion. Scrolling works in Arabic (RTL) as the
 * browser lays it out.
 */
export function BannerSlideshow({
  slides,
  fallbackAlt,
  sizes,
  pictureClassName,
  imgClassName,
  className,
}: {
  slides: CatalogBannerSlide[];
  fallbackAlt: string;
  sizes: string;
  pictureClassName?: string;
  imgClassName?: string;
  className?: string;
}) {
  const copy = useShopCopy();
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // The shopper's own stop (pause button) wins over hover / focus resuming.
  const [stopped, setStopped] = useState(false);
  const count = slides.length;

  const goTo = useCallback((next: number) => {
    const track = trackRef.current;
    const target = track?.children[next] as HTMLElement | undefined;
    if (!track || !target) return;
    // Offset from the track's start edge works the same in LTR and RTL.
    const start = target.offsetLeft - (track.firstElementChild as HTMLElement).offsetLeft;
    if (typeof track.scrollTo === "function") {
      track.scrollTo({ left: start, behavior: "smooth" });
    } else {
      track.scrollLeft = start;
    }
    setIndex(next);
  }, []);

  // The shown slide follows the scroll (swipe, arrows, dots).
  useEffect(() => {
    const track = trackRef.current;
    if (!track || count < 2) return;
    const onScroll = () => {
      const width = track.clientWidth || 1;
      setIndex(Math.min(count - 1, Math.round(Math.abs(track.scrollLeft) / width)));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, [count]);

  useEffect(() => {
    if (count < 2 || paused || stopped) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      goTo((index + 1) % count);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [count, goTo, index, paused, stopped]);

  if (count === 0) return null;
  if (count === 1) {
    const slide = slides[0];
    return (
      <div className={className}>
        <SlideLink href={slide.href}>
          <BannerPicture
            slide={slide}
            alt={slide.imageAlt ?? fallbackAlt}
            sizes={sizes}
            eager
            pictureClassName={pictureClassName}
            imgClassName={imgClassName}
          />
        </SlideLink>
      </div>
    );
  }

  return (
    <section
      className={`${bannerSlideshow} ${className ?? ""}`}
      aria-roledescription={copy("catalog.banner.carousel")}
      aria-label={copy("catalog.banner.slides")}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div ref={trackRef} className={bannerSlideshowTrack}>
        {slides.map((slide, slideIndex) => (
          <div
            key={`${slide.image}-${slideIndex}`}
            className={bannerSlideshowSlide}
            role="group"
            aria-roledescription={copy("catalog.banner.slide")}
            aria-label={copy("catalog.banner.slideOf", { slideNumber: slideIndex + 1, slideCount: count })}
            aria-hidden={slideIndex !== index}
            inert={slideIndex !== index}
          >
            <SlideLink href={slide.href}>
              <BannerPicture
                slide={slide}
                alt={slide.imageAlt ?? fallbackAlt}
                sizes={sizes}
                eager={slideIndex === 0}
                pictureClassName={pictureClassName}
                imgClassName={imgClassName}
              />
            </SlideLink>
          </div>
        ))}
      </div>
      <button
        type="button"
        className={`${bannerSlideshowArrow} start-2`}
        aria-label={copy("catalog.banner.previous")}
        onClick={() => goTo((index - 1 + count) % count)}
      >
        <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden />
      </button>
      <button
        type="button"
        className={`${bannerSlideshowArrow} end-2`}
        aria-label={copy("catalog.banner.next")}
        onClick={() => goTo((index + 1) % count)}
      >
        <ChevronRight className="size-5 rtl:rotate-180" aria-hidden />
      </button>
      <div className={bannerSlideshowDots}>
        <button
          type="button"
          className={bannerSlideshowPause}
          aria-label={copy(stopped ? "catalog.banner.play" : "catalog.banner.pause")}
          aria-pressed={stopped}
          onClick={() => setStopped((value) => !value)}
        >
          {stopped ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
        </button>
        {slides.map((slide, slideIndex) => (
          <button
            key={`dot-${slide.image}-${slideIndex}`}
            type="button"
            className={bannerSlideshowDot}
            aria-label={copy("catalog.banner.goTo", { slideNumber: slideIndex + 1 })}
            aria-current={slideIndex === index ? "true" : undefined}
            onClick={() => goTo(slideIndex)}
          />
        ))}
      </div>
    </section>
  );
}
