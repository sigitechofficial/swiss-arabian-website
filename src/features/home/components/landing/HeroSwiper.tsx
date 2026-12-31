"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { fallbackHeroSlides, type HeroSlide } from "../../constants/heroSlides";
import {
  heroArrow,
  heroDot,
  heroDotMark,
  heroPlayToggle,
  heroDots,
  heroArrowNext,
  heroArrowPrev,
  heroImg,
  heroSlide,
  heroSlideLink,
  heroSwiper,
} from "@/styles/landingChrome";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { getImageProps } from "next/image";
import { MediaImage } from "@/components/ui/MediaImage";
import { isOptimizableImageSrc } from "@/lib/images/remoteImagePatterns";
import { HeroPicture } from "./HeroPicture";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useMotionReady } from "@/lib/motion/motionReady";

const DEFAULT_AUTOPLAY_MS = 5500;
/** The hero spans the full viewport width. */
const HERO_SIZES = "100vw";

export type HeroSwiperProps = {
  slides?: HeroSlide[];
  autoplay?: boolean;
  autoplayIntervalMs?: number;
  showNavigation?: boolean;
  /** Called with the slide now on screen, so the hero can show that slide's own words. */
  onSlideChange?: (index: number) => void;
};

export function HeroSwiper({
  slides,
  autoplay = true,
  autoplayIntervalMs = DEFAULT_AUTOPLAY_MS,
  showNavigation = true,
  onSlideChange,
}: HeroSwiperProps = {}) {
  const copy = useShopCopy();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // The shopper's own stop: the slideshow stays still until they start it again (UAE-G881).
  const [stopped, setStopped] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  // Hidden first only when the animation features are there to show it (798).
  const motionReady = useMotionReady();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const slideList = useMemo(() => (slides?.length ? slides : fallbackHeroSlides(copy)), [slides, copy]);
  const slideCount = slideList.length;
  const interval = Math.min(30000, Math.max(2000, autoplayIntervalMs));

  // Warm the cache for the other slides once the page is idle, through the
  // optimiser at the same responsive size the slide renders at — so they
  // don't compete with the first slide (the page's LCP image) on load.
  useEffect(() => {
    const rest = slideList.slice(1);
    if (rest.length === 0) return;
    const preload = () => {
      for (const slide of rest) {
        if (!isOptimizableImageSrc(slide.image)) continue;
        const { props } = getImageProps({
          src: slide.image,
          alt: "",
          fill: true,
          sizes: HERO_SIZES,
        });
        const img = new Image();
        img.sizes = HERO_SIZES;
        if (props.srcSet) img.srcset = props.srcSet;
        img.src = props.src;
      }
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(preload);
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(preload, 2000);
    return () => window.clearTimeout(id);
  }, [slideList]);
  useResetOnChange(slideCount, () => setIndex(0));

  useEffect(() => {
    onSlideChange?.(index);
  }, [index, onSlideChange]);

  const goTo = useCallback(
    (next: number) => {
      setIndex(((next % slideCount) + slideCount) % slideCount);
    },
    [slideCount],
  );

  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);
  const goPrev = useCallback(() => goTo(index - 1), [goTo, index]);
  // A sideways swipe on a phone changes the slide (UAE-G826); a tap still opens it.
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!autoplay || paused || stopped || prefersReducedMotion || slideCount <= 1) return;
    timerRef.current = setInterval(() => {
      setIndex((current) => (current + 1) % slideCount);
    }, interval);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [autoplay, paused, stopped, prefersReducedMotion, slideCount, interval]);

  const current = slideList[index] ?? slideList[0];
  if (!current) return null;

  return (
    <div
      className={heroSwiper}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={(event) => {
        const from = touchStart.current;
        const touch = event.changedTouches[0];
        touchStart.current = null;
        if (!from || !touch || slideCount <= 1) return;
        const dx = touch.clientX - from.x;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(touch.clientY - from.y)) return;
        // Right to left pages swipe the other way round.
        const rtl = document.documentElement.dir === "rtl";
        if (dx < 0 !== rtl) goNext();
        else goPrev();
      }}
    >
      <AnimatePresence initial={false} mode="sync">
        <m.div
          key={current.id}
          className={heroSlide}
          initial={motionReady ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReducedMotion ? 0.01 : 1.8,
            ease: "easeInOut",
          }}
        >
          {current.mobileImage ? (
            // Its own phone banner up to 700 px wide, not the desktop one cropped (C81).
            <HeroPicture
              desktop={current.image}
              mobile={current.mobileImage}
              alt={current.alt}
              objectPosition={current.objectPosition}
              mobileObjectPosition={current.mobileObjectPosition}
              fetchPriority={index === 0 ? "high" : "auto"}
            />
          ) : (
            <MediaImage
              src={current.image}
              alt={current.alt}
              className={heroImg}
              style={{ objectPosition: current.objectPosition }}
              draggable={false}
              fill
              sizes={HERO_SIZES}
              loading="eager"
              // Slide 1 is the page's LCP image; the others are warm in the cache.
              fetchPriority={index === 0 ? "high" : undefined}
            />
          )}
          {current.href ? (
            // The picture is the link (C64): banners print their own words and "Shop" on them.
            <LocaleLink
              href={current.href}
              className={heroSlideLink}
              aria-label={
                current.alt || current.title || copy("landing.hero.openSlide")
              }
            />
          ) : null}
        </m.div>
      </AnimatePresence>

      {slideCount > 1 ? (
        <ul className={heroDots} aria-label={copy("landing.hero.slides")}>
          {slideList.map((slide, position) => (
            <li key={slide.id}>
              <button
                type="button"
                className={heroDot}
                aria-label={copy("landing.hero.goToSlide", { number: position + 1, total: slideCount })}
                aria-current={position === index ? "true" : undefined}
                onClick={() => goTo(position)}
              >
                <span className={heroDotMark} />
              </button>
            </li>
          ))}
          {autoplay && !prefersReducedMotion ? (
            <li>
              <button
                type="button"
                className={heroPlayToggle}
                aria-label={copy(stopped ? "landing.hero.play" : "landing.hero.pause")}
                onClick={() => setStopped((value) => !value)}
              >
                {stopped ? (
                  <svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                    <path d="M3 1.5v11l9-5.5z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                    <path d="M3 1.5h3v11H3zM8 1.5h3v11H8z" />
                  </svg>
                )}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}

      {showNavigation && slideCount > 1 ? (
        <>
          <button
            type="button"
            className={`${heroArrow} ${heroArrowPrev}`}
            aria-label={copy("landing.hero.previousSlide")}
            onClick={goPrev}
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
          </button>
          <button
            type="button"
            className={`${heroArrow} ${heroArrowNext}`}
            aria-label={copy("landing.hero.nextSlide")}
            onClick={goNext}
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
          </button>
        </>
      ) : null}
    </div>
  );
}
