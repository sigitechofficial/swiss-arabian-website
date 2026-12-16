"use client";

import { contentOr } from "@/lib/i18n/ContentLanguage";
import { useCallback, useEffect, useRef, useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { useShopableVideo } from "@/features/merchandising";
import type { ShopableVideoSlide } from "@/features/merchandising/types/merch";
import { shopableDisplayInput } from "@/features/merchandising/utils/playableShopableSlides";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { homeSectionSpace, homeTone } from "@/styles/landingChrome";
import { pageContainer } from "@/styles/siteChrome";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { isRestingCopy, recentreIndex, reelCopies, reelStartIndex, reelStepTarget } from "./reelLoop";
import { centredScrollLeft } from "@/lib/layout/stripScroll";

/** Browsers without `scrollend` treat the strip as settled this long after the last scroll event. */
const SETTLE_FALLBACK_MS = 140;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function slideKey(slide: ShopableVideoSlide, index: number): string {
  return `${slide.productId}-${slide.sku ?? slide.slug ?? "slide"}-${index}`;
}

const reelSection =
  `overflow-hidden ${homeTone} ${homeSectionSpace}`;

const reelHeading =
  "m-0 font-display text-[clamp(1.6rem,3vw,2.35rem)] leading-[1.12] font-medium tracking-[0.005em] text-[var(--ink,#241f1b)]";

const reelMark = "mx-auto -mt-1 mb-1 block w-fit max-w-full min-[750px]:mb-2";

const reelMarkSvg = "ms-auto block w-40 max-w-[70%] overflow-visible min-[750px]:w-[220px]";

const reelMarkPath =
  "fill-none stroke-[var(--gold,#b98a4b)] [stroke-width:3] [stroke-linecap:round] [stroke-miterlimit:10] [stroke-dasharray:1000] [stroke-dashoffset:1000] animate-[csDrawLine_1s_ease_0.3s_forwards] min-[750px]:[stroke-width:4] motion-reduce:animate-none";

const reelWrap =
  "relative overflow-visible before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:z-[4] before:w-[clamp(20px,3vw,36px)] before:bg-[linear-gradient(to_right,var(--home-tone)_0%,color-mix(in_srgb,var(--home-tone)_35%,transparent)_45%,transparent_100%)] before:content-[''] after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:z-[4] after:w-[clamp(20px,3vw,36px)] after:bg-[linear-gradient(to_left,var(--home-tone)_0%,color-mix(in_srgb,var(--home-tone)_35%,transparent)_45%,transparent_100%)] after:content-['']";

const reelArrow =
  "absolute top-[42%] z-[5] flex size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/55 bg-white p-0 text-[#202124] shadow-[0_12px_30px_rgba(0,0,0,0.12)] min-[750px]:size-[54px] [&_svg]:block [&_svg]:size-[48%] rtl:[&_svg]:-scale-x-100";

const reelSlider =
  "flex w-full touch-pan-x items-end gap-[18px] overflow-x-auto overflow-y-hidden overscroll-x-contain px-0 pt-9 pb-7 [scrollbar-width:none] snap-x snap-mandatory scroll-smooth min-[750px]:gap-7 min-[750px]:pt-10 min-[750px]:pb-5 motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden";

/**
 * A reel at its own 9:16 shape, never cropped (QA-63, the owner: "this needs to be vertical… how
 * insta reels shows"; the 720x1280 videos were drawn at 5:6, a third cut away). Sized so the
 * section title, the reel (grown 1.1x / 1.14x when centred) and its product card fit one screen
 * under the header: phones the width (74%) or the screen's height, whichever is smaller; from 750px
 * at most 270px wide. Never narrower than its product card can be read at (phones 190px, from
 * 750px 200px): a short or zoomed-in window shrank reels to 118px and cut the card's name and price
 * (owner, Azure dev 2026-12-14); such a window scrolls a little instead.
 */
const reelCard =
  "group/card w-[max(min(74%,190px),min(74%,calc((100svh-var(--site-header-h,6rem)-9rem)*0.5625/1.1)))] shrink-0 snap-center overflow-visible min-[750px]:w-[max(200px,min(270px,calc((100svh-var(--site-header-h,9.25rem)-11rem)*0.5625/1.14)))]";

const reelMedia =
  "relative aspect-[9/16] w-full origin-bottom scale-100 overflow-hidden rounded-2xl bg-[#f5f2ec] transition-transform duration-[450ms] ease-[ease] group-data-[active=true]/card:scale-110 min-[750px]:rounded-[18px] min-[750px]:group-data-[active=true]/card:scale-[1.14] motion-reduce:transition-none";

const reelVideo = "block size-full object-cover";

const reelControls =
  "absolute bottom-3 start-3 z-[4] flex translate-y-2 gap-2 opacity-0 transition-[opacity,transform] duration-[250ms] group-hover/card:translate-y-0 group-hover/card:opacity-100 group-data-[active=true]/card:translate-y-0 group-data-[active=true]/card:opacity-100 min-[750px]:translate-y-0 min-[750px]:opacity-100 motion-reduce:transition-none";

const reelControl =
  "inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-white/92 p-0 text-[#202124] shadow-[0_12px_26px_rgba(0,0,0,0.16)] min-[750px]:size-[34px] [&_svg]:size-[46%]";

const reelProduct =
  "@container mt-2 flex items-center gap-2 rounded-[14px] border border-[#e2e2e2] bg-white px-2.5 py-1.5 text-start text-[var(--ink,#241f1b)] no-underline transition-[transform,border-color] duration-300 hover:-translate-y-[3px] hover:border-copper min-[750px]:mt-2.5 min-[750px]:gap-2.5 min-[750px]:px-3 min-[750px]:py-2 motion-reduce:transition-none";

// A narrow card (under 13rem) gives the name and price its room: no thumbnail.
const reelProductImg =
  "size-10 shrink-0 @max-[13rem]:hidden overflow-hidden rounded-full bg-[#f5f2ec] min-[750px]:size-11 [&_img]:block [&_img]:size-full [&_img]:object-contain";

// Up to two lines at every width, so a name is read whole (not "S…" or "SHAGHAF VANILLA T…").
const reelProductTitle =
  "block line-clamp-2 [overflow-wrap:anywhere] text-label leading-[1.15] font-semibold min-[750px]:text-body-sm";

// The price is always whole: never shortened or cut off.
const reelProductPrice =
  "block whitespace-nowrap text-caption leading-[1.15] text-[var(--ink-2,#5b5148)] min-[750px]:text-label";

export type LandingReelProps = {
  /** Optional CMS heading override; falls back to merchandising section title. */
  heading?: string | null;
};

export function LandingReel({ heading }: LandingReelProps = {}) {
  const t = useShopCopy();
  const { slides, sectionTitle, isReady } = useShopableVideo();
  const title = heading?.trim() || sectionTitle;
  const sliderRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const setSize = slides.length;
  const looping = reelCopies(setSize) > 1;
  const loopSlides = looping ? [...slides, ...slides, ...slides] : slides;
  const startIndex = reelStartIndex(setSize);
  const trackCount = loopSlides.length;
  /** The card the strip rests on once scrolling has settled (arrows step from here). */
  const settledRef = useRef(startIndex);
  /** Where an arrow scroll still running is heading, so quick presses add up. */
  const targetRef = useRef<number | null>(null);
  /** The card whose video was last started, so a settle on the same card does not restart it. */
  const playingRef = useRef<number | null>(null);
  const [active, setActive] = useState(startIndex);
  const [playing, setPlaying] = useState<Record<number, boolean>>({});
  const [muted, setMuted] = useState<Record<number, boolean>>({});

  const nearestIndex = useCallback(() => {
    const slider = sliderRef.current;
    if (!slider) return 0;
    const mid = slider.getBoundingClientRect().left + slider.clientWidth / 2;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    cardRefs.current.forEach((card, index) => {
      if (!card) return;
      const box = card.getBoundingClientRect();
      const dist = Math.abs(box.left + box.width / 2 - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = index;
      }
    });
    return best;
  }, []);

  /**
   * `instant` is spelled out: `auto` follows the slider's CSS `scroll-behavior: smooth`,
   * so the loop's jump used to animate across the strip.
   */
  const scrollToIndex = useCallback((index: number, behavior: "smooth" | "instant") => {
    const slider = sliderRef.current;
    const card = cardRefs.current[index];
    if (!slider || !card) return;
    // Measured on screen: right-to-left strips count scrollLeft below zero (UAE-G872).
    const left = centredScrollLeft(slider, card);
    slider.scrollTo({ left, behavior: behavior === "smooth" && prefersReducedMotion() ? "instant" : behavior });
  }, []);

  const playIndex = useCallback(async (index: number) => {
    playingRef.current = index;
    videoRefs.current.forEach((video, i) => {
      if (!video || i === index) return;
      video.pause();
      video.muted = true;
    });
    setPlaying((prev) => {
      const next: Record<number, boolean> = {};
      for (let i = 0; i < trackCount; i += 1) {
        next[i] = i === index ? Boolean(prev[i]) : false;
      }
      return next;
    });
    const video = videoRefs.current[index];
    if (!video || prefersReducedMotion()) return;
    video.muted = true;
    setMuted((prev) => ({ ...prev, [index]: true }));
    try {
      await video.play();
      setPlaying((prev) => ({ ...prev, [index]: true }));
    } catch {
      setPlaying((prev) => ({ ...prev, [index]: false }));
    }
  }, [trackCount]);

  /**
   * Runs once scrolling has stopped: a card resting in an outer copy is swapped for the
   * same slide in the middle copy (instantly; the strip looks the same), then it becomes
   * the active card and plays. Cards passed on the way are never played.
   */
  const settle = useCallback(() => {
    targetRef.current = null;
    let index = nearestIndex();
    if (looping && !isRestingCopy(index, setSize)) {
      const resting = recentreIndex(index, setSize);
      const from = videoRefs.current[index];
      const to = videoRefs.current[resting];
      if (from && to && playingRef.current === index && Number.isFinite(from.currentTime)) {
        to.currentTime = from.currentTime;
      }
      if (playingRef.current === index) playingRef.current = null;
      scrollToIndex(resting, "instant");
      index = resting;
    }
    settledRef.current = index;
    setActive(index);
    if (playingRef.current !== index) void playIndex(index);
  }, [looping, nearestIndex, playIndex, scrollToIndex, setSize]);

  // New start slide or track list: reset playback state.
  useResetOnChange(`${startIndex}:${trackCount}`, () => {
    setActive(startIndex);
    setPlaying({});
    setMuted({});
  });

  // Centre the start card once the cards are laid out, and keep the resting card
  // centred when the strip changes width (rotation, window resize).
  useEffect(() => {
    const slider = sliderRef.current;
    if (!trackCount || !slider) return;
    settledRef.current = startIndex;
    targetRef.current = null;
    playingRef.current = null;
    const frame = requestAnimationFrame(() => {
      scrollToIndex(startIndex, "instant");
      void playIndex(startIndex);
    });
    let width = slider.clientWidth;
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (slider.clientWidth === width) return;
            width = slider.clientWidth;
            scrollToIndex(settledRef.current, "instant");
          });
    observer?.observe(slider);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [playIndex, scrollToIndex, startIndex, trackCount]);

  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider || !trackCount) return;
    if ("onscrollend" in window) {
      slider.addEventListener("scrollend", settle);
      return () => slider.removeEventListener("scrollend", settle);
    }
    // Browsers without `scrollend`: settle a short while after the last scroll event.
    let timer = 0;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, SETTLE_FALLBACK_MS);
    };
    slider.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      slider.removeEventListener("scroll", onScroll);
    };
  }, [settle, trackCount]);

  if (!isReady || !slides.length) return null;

  const step = (direction: -1 | 1) => {
    const from = targetRef.current ?? settledRef.current;
    const next = reelStepTarget(from, direction, setSize, settledRef.current);
    if (next === from) return;
    targetRef.current = next;
    scrollToIndex(next, "smooth");
  };

  const togglePlay = async (index: number) => {
    const video = videoRefs.current[index];
    if (!video) return;
    if (index !== settledRef.current) {
      // A side card: bring it to the centre; it plays once the strip settles there.
      targetRef.current = index;
      scrollToIndex(index, "smooth");
      return;
    }
    if (video.paused) {
      playingRef.current = index;
      video.muted = muted[index] !== false;
      try {
        await video.play();
        setPlaying((prev) => ({ ...prev, [index]: true }));
      } catch {
        setPlaying((prev) => ({ ...prev, [index]: false }));
      }
      return;
    }
    video.pause();
    setPlaying((prev) => ({ ...prev, [index]: false }));
  };

  const toggleMute = (index: number) => {
    const video = videoRefs.current[index];
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setMuted((prev) => ({ ...prev, [index]: nextMuted }));
  };

  return (
    <section id="scent-reel" className={reelSection} aria-label={title}>
      <div className={`${pageContainer} text-center`}>
        <p className={reelHeading}>{contentOr(heading, title)}</p>
        <div className={reelMark} aria-hidden="true">
          <svg className={reelMarkSvg} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 445 190.1" fill="none">
            <path
              className={reelMarkPath}
              d="M60.8,92.3c0,0,160-21.3,323.2-3.6c0.3,0,0.3,0.5,0,0.5c-34-0.3-240.7-1.2-286.2,12.4c-0.5,0.1-0.3,0.8,0.2,0.8 c21.6-1.8,142.1-11,190.6,5.9"
            />
          </svg>
        </div>

        <div className={reelWrap}>
          {slides.length > 1 ? (
            <button className={`${reelArrow} start-2 min-[750px]:start-9`} type="button" onClick={() => step(-1)} aria-label={t("landing.reel.previous")}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 18L9 12L15 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ) : null}

          <div className={reelSlider} ref={sliderRef} aria-label={title}>
            {loopSlides.map((slide, index) => {
              const isActive = active === index;
              // The outer copies only exist for the loop: screen readers and the Tab key see each slide once.
              const isClone = !isRestingCopy(index, setSize);
              const cloneTab = isClone ? -1 : undefined;
              const isPlaying = Boolean(playing[index]);
              const isMuted = muted[index] !== false;
              const imageUrl = resolveCatalogImageUrl(slide.image);
              const href = slide.slug?.trim() ? `/products/${slide.slug.trim()}` : null;
              const videoUrl = slide.video?.url?.trim() ?? "";
              const productInner = (
                <>
                  <span className={reelProductImg}>
                    {imageUrl ? (
                      <img src={imageUrl} alt="" width={66} height={66} />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={reelProductTitle}>{slide.name}</span>
                    <span className={reelProductPrice}>
                      {/* This shopper's price (the one rule, D56). */}
                      <ShopperPrice product={shopableDisplayInput(slide)} unavailable={t("cart.unavailable.UNAVAILABLE")} className="ms-[6px]" />
                    </span>
                  </span>
                </>
              );

              return (
                <article
                  key={slideKey(slide, index)}
                  className={reelCard}
                  data-active={isActive ? "true" : undefined}
                  aria-hidden={isClone ? true : undefined}
                  ref={(node) => {
                    cardRefs.current[index] = node;
                  }}
                >
                  <div className={reelMedia}>
                    <video
                      className={reelVideo}
                      ref={(node) => {
                        videoRefs.current[index] = node;
                      }}
                      muted
                      loop
                      playsInline
                      preload={index === startIndex ? "metadata" : "none"}
                      poster={imageUrl ?? undefined}
                      src={videoUrl}
                      onPlay={() => setPlaying((prev) => ({ ...prev, [index]: true }))}
                      onPause={() => setPlaying((prev) => ({ ...prev, [index]: false }))}
                    />
                    <div className={reelControls}>
                      <button
                        className={reelControl}
                        type="button"
                        tabIndex={cloneTab}
                        aria-label={t(isPlaying ? "landing.reel.pause" : "landing.reel.play")}
                        onClick={() => void togglePlay(index)}
                      >
                        <svg className={isPlaying ? "hidden" : "block"} viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M8 5.5v13l11-6.5L8 5.5Z" fill="currentColor" />
                        </svg>
                        <svg className={isPlaying ? "block" : "hidden"} viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M7 5h3.4v14H7V5Zm6.6 0H17v14h-3.4V5Z" fill="currentColor" />
                        </svg>
                      </button>
                      <button
                        className={reelControl}
                        type="button"
                        tabIndex={cloneTab}
                        aria-label={t(isMuted ? "landing.reel.unmute" : "landing.reel.mute")}
                        onClick={() => toggleMute(index)}
                      >
                        <svg className={isMuted ? "hidden" : "block"} viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M4.5 9.5v5h3.2l4.4 3.6c.6.5 1.4.1 1.4-.7V6.6c0-.8-.9-1.2-1.4-.7L7.7 9.5H4.5Z" fill="currentColor" />
                          <path d="M16.5 8.2c1.1 1 1.7 2.3 1.7 3.8s-.6 2.8-1.7 3.8M18.8 5.8c1.7 1.6 2.7 3.8 2.7 6.2s-1 4.6-2.7 6.2" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                        </svg>
                        <svg className={isMuted ? "block" : "hidden"} viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M4.5 9.5v5h3.2l4.4 3.6c.6.5 1.4.1 1.4-.7V6.6c0-.8-.9-1.2-1.4-.7L7.7 9.5H4.5Z" fill="currentColor" />
                          <path d="M17 9l4 4m0-4l-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  {href ? (
                    <LocaleLink className={reelProduct} href={href} tabIndex={cloneTab}>
                      {productInner}
                    </LocaleLink>
                  ) : (
                    <div className={reelProduct}>{productInner}</div>
                  )}
                </article>
              );
            })}
          </div>

          {slides.length > 1 ? (
            <button className={`${reelArrow} end-2 min-[750px]:end-9`} type="button" onClick={() => step(1)} aria-label={t("landing.reel.next")}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 6L15 12L9 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
