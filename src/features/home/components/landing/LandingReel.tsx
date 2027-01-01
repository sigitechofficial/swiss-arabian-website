"use client";

import { contentOr } from "@/lib/i18n/ContentLanguage";
import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { useShopableVideo } from "@/features/merchandising";
import type { ShopableVideoSlide } from "@/features/merchandising/types/merch";
import { shopableDisplayInput } from "@/features/merchandising/utils/playableShopableSlides";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { landingHeadingSize } from "@/styles/headingSize";
import { homeSectionSpace, homeTone } from "@/styles/landingChrome";
import { pageContainer } from "@/styles/siteChrome";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { isFilmReady, isRestingCopy, recentreIndex, reelCopies, reelStartIndex, reelStepTarget } from "./reelLoop";
import { centredScrollLeft } from "@/lib/layout/stripScroll";
import { SizedImage } from "@/components/ui/SizedImage";
import { tileGround, photoCorner } from "@/styles/productCard";

/** Browsers without `scrollend` treat the strip as settled this long after the last scroll event. */
const SETTLE_FALLBACK_MS = 140;

/** The films start to load when the row is this close to the screen, so they are ready on arrival. */
const NEAR_SCREEN = "300px 0px";
/** The centre film plays while at least this much of the row is on screen. */
const PLAY_THRESHOLD = 0.25;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * A reel waiting at the side shows its own film, as in the design, not the product photo (the
 * poster stays until the frame is there, and for a film that cannot load).
 */
function showOpeningFrame(event: SyntheticEvent<HTMLVideoElement>): void {
  const video = event.currentTarget;
  if (video.paused && video.currentTime === 0) video.currentTime = 0.1;
}

function slideKey(slide: ShopableVideoSlide, index: number): string {
  return `${slide.productId}-${slide.sku ?? slide.slug ?? "slide"}-${index}`;
}

const reelSection =
  `overflow-hidden ${homeTone} ${homeSectionSpace}`;

const reelHeading =
  `m-0 mb-3 font-display ${landingHeadingSize} leading-[1.12] tracking-[0.005em] text-[var(--ink,#241f1b)]`;

/**
 * The design's stage: three reels on one line, the centre one 1.28x the others; five from 1200px when
 * there are that many (owner, 2026-12-24: the row used a third of a laptop's width). `--reel-w` is a
 * side reel's width and `--reel-gap` the space between any two: as the centre one grows into it, the
 * reels beside move out as far (`reelShift`), so every space stays the same (owner, 2026-12-26). From 750px the
 * slider is exactly as wide as the reels it shows, so the others only come in with the arrows or a swipe; on
 * phones the centre reel takes most of the width and its two neighbours show at the edges.
 *
 * The centre film is as tall as the visible screen leaves (owner, 2026-12-24): `--reel-film` is the
 * screen (`svh`: a phone's browser bars counted as showing) less the header as it stays while
 * scrolling, the title and the product card, so title, film and card are seen at once. Never under
 * 340px (320px from 750px), to stay readable on a short screen, and never over 560px (700px), so a
 * very tall screen does not stretch it. The whole 9:16 film always shows: its height sets its width,
 * and a narrow screen (56% of the row beside, all the reels shown from 750px) can only make it smaller.
 */
const reelWrap =
  "relative mx-auto [--reel-film:clamp(340px,100svh-11.5rem,560px)] [--reel-gap:10px] [--reel-w:min(56%,calc(var(--reel-film)*0.5625/1.28))] min-[750px]:[--reel-film:clamp(320px,100svh-16.75rem,700px)] min-[750px]:[--reel-gap:18px] min-[750px]:[--reel-w:min(calc(var(--reel-film)*0.5625/1.28),calc((100vw-6.5rem)/3.28))] [--reel-shown:3] min-[1000px]:max-w-[calc(var(--reel-w)*(var(--reel-shown)+0.28)+var(--reel-gap)*(var(--reel-shown)-1)+10rem)]";

/** Five reels: the row is as wide as the screen, not the page's column, less the arrows and edges. */
const reelWrapFive =
  "min-[1200px]:[--reel-shown:5] min-[1200px]:[--reel-w:min(calc(var(--reel-film)*0.5625/1.28),calc((100vw-17rem)/5.28))]";
/** The screens `reelWrapFive` is for. */
const FIVE_REELS = "(min-width: 1200px)";

const reelArrow =
  "absolute top-[55%] z-[5] flex size-12 -translate-y-1/2 max-[749px]:hidden cursor-pointer items-center justify-center rounded-full border border-white/55 bg-white p-0 text-[#202124] shadow-[0_12px_30px_rgba(0,0,0,0.12)] min-[750px]:size-[54px] [&_svg]:block [&_svg]:size-[48%] rtl:[&_svg]:-scale-x-100";

// The space above is what the centre reel grows into: 0.28 of a side reel's height.
const reelSlider =
  "group/reel mx-auto flex w-full touch-pan-x items-start gap-[var(--reel-gap)] overflow-x-auto overflow-y-hidden overscroll-x-contain px-0 min-[750px]:px-[calc(var(--reel-w)*0.14)] pt-[calc(var(--reel-w)*0.5+4px)] pb-2 [scrollbar-width:none] snap-x snap-mandatory scroll-smooth min-[750px]:max-w-[calc(var(--reel-w)*(var(--reel-shown)+0.28)+var(--reel-gap)*(var(--reel-shown)-1))] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden";

const reelCard =
  "group/card relative w-[var(--reel-w)] shrink-0 snap-center overflow-visible data-[active=true]:z-[1]";

// What the card holds moves, not the card: scrolling still finds and snaps to it where it was.
const reelShift =
  "transition-[translate] duration-[450ms] ease-[ease] group-data-[side=before]/card:-translate-x-[14%] group-data-[side=after]/card:translate-x-[14%] group-data-[jump]/reel:transition-none motion-reduce:transition-none rtl:group-data-[side=before]/card:translate-x-[14%] rtl:group-data-[side=after]/card:-translate-x-[14%]";

// 20px corners on all three: the centre one's 15.6px grow with it.
// `data-jump`: the loop's unseen swap to the same slide in the middle copy, so nothing grows twice.
const reelMedia =
  "relative aspect-[9/16] w-full origin-bottom scale-100 overflow-hidden rounded-2xl bg-[#f5f2ec] transition-[scale,border-radius] duration-[450ms] ease-[ease] group-data-[active=true]/card:scale-[1.28] group-data-[jump]/reel:transition-none min-[750px]:rounded-[20px] min-[750px]:group-data-[active=true]/card:rounded-[15.6px] motion-reduce:transition-none";

const reelVideo = "block size-full cursor-pointer object-cover";

const reelControls =
  "absolute bottom-3 start-3 z-[4] flex translate-y-2 gap-2 opacity-0 transition-[opacity,transform] duration-[250ms] group-hover/card:translate-y-0 group-hover/card:opacity-100 group-data-[active=true]/card:translate-y-0 group-data-[active=true]/card:opacity-100 min-[750px]:translate-y-0 min-[750px]:opacity-100 motion-reduce:transition-none";

const reelControl =
  "inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-white/92 p-0 text-[#202124] shadow-[0_12px_26px_rgba(0,0,0,0.16)] min-[750px]:size-[34px] [&_svg]:size-[46%]";

const reelProduct =
  `${photoCorner} @container mt-2 flex group-data-[active=true]/card:-mx-[14%] items-center gap-2 border border-[#e2e2e2] bg-white px-2.5 py-1.5 text-start text-[var(--ink,#241f1b)] no-underline transition-[transform,border-color] duration-300 hover:-translate-y-[3px] hover:border-copper min-[750px]:mt-2.5 min-[750px]:gap-2.5 min-[750px]:px-3 min-[750px]:py-2 motion-reduce:transition-none`;

// A narrow card (under 13rem) gives the name and price its room: no thumbnail.
const reelProductImg =
  `${tileGround} ` +
  "size-10 shrink-0 @max-[13rem]:hidden overflow-hidden rounded-full bg-[#f5f2ec] min-[750px]:size-11 [&_img]:block [&_img]:size-full [&_img]:object-contain";

// Up to two lines at every width, so a name is read whole (not "S…" or "SHAGHAF VANILLA T…").
const reelProductTitle =
  "block line-clamp-2 [overflow-wrap:anywhere] text-label leading-[1.15] font-semibold min-[750px]:text-body-sm";

// Each price is always whole. When both do not fit on one line (Kuwait's "KWD 30.000"), the old price
// and its "30% off" go to the next line, never out of the card.
const reelProductPrice =
  "flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-caption leading-[1.15] text-[var(--ink-2,#5b5148)] min-[750px]:text-label";

export type LandingReelProps = {
  /** Optional CMS heading override; falls back to merchandising section title. */
  heading?: string | null;
};

export function LandingReel({ heading }: LandingReelProps = {}) {
  const t = useShopCopy();
  const { slides, sectionTitle, isReady } = useShopableVideo();
  const title = heading?.trim() || sectionTitle || t("merch.reels.title");
  const sliderRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const setSize = slides.length;
  const canShowFive = setSize >= 5;
  const wideScreen = useMediaQuery(FIVE_REELS);
  /** How many reels show on each side of the centre one. */
  const beside = canShowFive && wideScreen ? 2 : 1;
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
  /** The films last made ready, to let go of those that no longer are. */
  const readyFilmsRef = useRef<ReadonlySet<number>>(new Set());
  /** The row is on screen: only then does a film play. */
  const onScreenRef = useRef(false);
  /** The shopper paused the centre film: coming back to the row does not start it again. */
  const pausedByShopperRef = useRef(false);
  const previewRef = useRef<{ index: number; resumeCentre: boolean } | null>(null);
  /** The row has been close to the screen: before that no film is downloaded at all. */
  const [loadFilms, setLoadFilms] = useState(false);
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
    pausedByShopperRef.current = false;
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
    // Off screen it waits: it starts when the row comes into view (below).
    if (!onScreenRef.current) return;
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
      // The same slide in the middle copy is drawn large at once, then scrolled to: nothing is seen.
      const slider = sliderRef.current;
      slider?.setAttribute("data-jump", "");
      flushSync(() => setActive(resting));
      scrollToIndex(resting, "instant");
      requestAnimationFrame(() => requestAnimationFrame(() => slider?.removeAttribute("data-jump")));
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

  // Load and play only for shoppers who reach the row: films load when it comes close, the centre one
  // plays while it is on screen and waits (with its sound setting kept) while it is not.
  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider || !trackCount) return;
    const setOnScreen = (onScreen: boolean) => {
      onScreenRef.current = onScreen;
      const video = playingRef.current === null ? null : videoRefs.current[playingRef.current];
      if (!video) return;
      if (!onScreen) video.pause();
      else if (!pausedByShopperRef.current && !prefersReducedMotion()) void video.play().catch(() => undefined);
    };
    if (typeof IntersectionObserver === "undefined") {
      onScreenRef.current = true;
      const timer = window.setTimeout(() => setLoadFilms(true), 0);
      return () => window.clearTimeout(timer);
    }
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setLoadFilms(true);
        near.disconnect();
      },
      { rootMargin: NEAR_SCREEN },
    );
    const visible = new IntersectionObserver(([entry]) => setOnScreen(Boolean(entry?.isIntersecting)), {
      threshold: PLAY_THRESHOLD,
    });
    near.observe(slider);
    visible.observe(slider);
    return () => {
      near.disconnect();
      visible.disconnect();
    };
  }, [trackCount]);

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

  // A film the shopper has moved away from is let go: the browser keeps its connection open otherwise,
  // and with a few of them held (six per host) the next film waits many seconds to start.
  useEffect(() => {
    if (!loadFilms) return;
    const ready = new Set(
      videoRefs.current.flatMap((_, index) => (isFilmReady(index, active, setSize, beside) ? [index] : [])),
    );
    for (const index of readyFilmsRef.current) if (!ready.has(index)) videoRefs.current[index]?.load();
    readyFilmsRef.current = ready;
  }, [active, beside, loadFilms, setSize]);

  // The reel nearest the centre grows while the strip is still moving, as it arrives.
  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider || !trackCount) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setActive(nearestIndex()));
    };
    slider.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      slider.removeEventListener("scroll", onScroll);
    };
  }, [nearestIndex, trackCount]);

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
    pausedByShopperRef.current = !video.paused;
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

  /**
   * Hover on laptops (owner 2027-01-01): a side film plays, muted, while the mouse rests on it, and the
   * centre one waits, so one film plays at a time. Touch screens have no hover: a tap brings it to the centre.
   */
  const previewStart = (index: number, pointerType: string) => {
    if (pointerType !== "mouse" || index === settledRef.current || prefersReducedMotion()) return;
    const video = videoRefs.current[index];
    if (!video) return;
    const centre = playingRef.current === null ? null : videoRefs.current[playingRef.current];
    previewRef.current = { index, resumeCentre: Boolean(centre && !centre.paused) };
    centre?.pause();
    video.muted = true;
    void video.play().catch(() => undefined);
  };

  const previewEnd = (index: number) => {
    const preview = previewRef.current;
    if (!preview || preview.index !== index) return;
    previewRef.current = null;
    // Brought to the centre meanwhile (clicked): it keeps playing there.
    if (index === settledRef.current) return;
    videoRefs.current[index]?.pause();
    const centre = playingRef.current === null ? null : videoRefs.current[playingRef.current];
    if (preview.resumeCentre && centre && onScreenRef.current && !pausedByShopperRef.current) {
      void centre.play().catch(() => undefined);
    }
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
      </div>
      <div className="px-[var(--chrome-edge,1rem)]">
        <div className={canShowFive ? `${reelWrap} ${reelWrapFive}` : reelWrap}>
          {slides.length > 1 ? (
            <button className={`${reelArrow} start-2 min-[1000px]:start-0`} type="button" onClick={() => step(-1)} aria-label={t("landing.reel.previous")}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 18L9 12L15 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ) : null}

          <div className={setSize === 1 ? `${reelSlider} justify-center` : reelSlider} ref={sliderRef} aria-label={title}>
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
                      <SizedImage width={44} height={44} src={imageUrl} alt="" />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={reelProductTitle}>{slide.name}</span>
                    <span className={reelProductPrice}>
                      {/* This shopper's price (the one rule, D56). */}
                      <ShopperPrice product={shopableDisplayInput(slide)} unavailable={t("cart.unavailable.UNAVAILABLE")} />
                    </span>
                  </span>
                </>
              );

              return (
                <article
                  key={slideKey(slide, index)}
                  className={reelCard}
                  data-active={isActive ? "true" : undefined}
                  data-side={isActive ? undefined : index < active ? "before" : "after"}
                  aria-hidden={isClone ? true : undefined}
                  ref={(node) => {
                    cardRefs.current[index] = node;
                  }}
                >
                  <div className={reelShift}>
                    <div className={reelMedia}>
                      <video
                        className={reelVideo}
                        ref={(node) => {
                          videoRefs.current[index] = node;
                        }}
                        muted
                        loop
                        playsInline
                        preload={loadFilms && isFilmReady(index, active, setSize, beside) ? "metadata" : "none"}
                        poster={imageUrl ?? undefined}
                        src={videoUrl}
                        onLoadedMetadata={showOpeningFrame}
                        // The whole film answers a click, not only the play button (owner 2027-01-01): the centre one
                        // plays or pauses, a side one comes to the centre and plays. Keyboards use the buttons.
                        onClick={() => void togglePlay(index)}
                        onPointerEnter={(event) => previewStart(index, event.pointerType)}
                        onPointerLeave={() => previewEnd(index)}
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
                  </div>
                </article>
              );
            })}
          </div>

          {slides.length > 1 ? (
            <button className={`${reelArrow} end-2 min-[1000px]:end-0`} type="button" onClick={() => step(1)} aria-label={t("landing.reel.next")}>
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
