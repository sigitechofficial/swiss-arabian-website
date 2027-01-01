"use client";

import { ContentText } from "@/lib/i18n/ContentLanguage";
import { useBrandSocialLinks } from "@/lib/social/brandSocialLinks";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useBrand } from "@/lib/storefront/StorefrontHostProvider";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { MediaImage } from "@/components/ui/MediaImage";
import { useShopableVideo } from "@/features/merchandising";
import type { ShopableVideoSlide } from "@/features/merchandising/types/merch";
import { shopableDisplayInput } from "@/features/merchandising/utils/playableShopableSlides";
import { SapilShopperPrice } from "../shared/SapilShopperPrice";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, SectionHead, Wrap, cx } from "../../ui";
import { ChatIcon, HeartIcon, InstagramIcon, MutedIcon, PlayIcon, SendIcon, SoundIcon } from "../shared/icons";
import { SapilLink } from "../shared/SapilLink";
import type { TextPart } from "./cmsSections";
import { HOME_SECTION_PAD, TitleParts, sectionTitleProps } from "./HomeParts";
import { RAIL_HEAD_DESKTOP_ONLY, RailControls } from "./useRail";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * True while the element is at least `threshold` visible. Watches the element through a
 * callback ref (`setRef`), so it still works when the element first renders after data loads.
 */
function useInView<T extends Element>(threshold: number) {
  const ref = useRef<T | null>(null);
  const [el, setEl] = useState<T | null>(null);
  const [inView, setInView] = useState(false);
  const setRef = useCallback((node: T | null) => {
    ref.current = node;
    setEl(node);
  }, []);
  useEffect(() => {
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [el, threshold]);
  return { ref, setRef, inView };
}

/** A real mouse (not touch), so hovering a reel can pick it. */
function canHover() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

const SHOP_PILL =
  "absolute left-[12px] right-[12px] bottom-[14px] z-[4] flex items-center justify-center gap-[8px] bg-[rgba(255,255,255,.95)] rounded-full py-[10px] px-[16px] text-[13px] font-[500] shadow-[0_8px_20px_-10px_rgba(0,0,0,.35)] [transition:background_.2s] hover:bg-sapil-white";

function videoOf(slide: ShopableVideoSlide) {
  return slide.video?.url ?? null;
}

/**
 * Hero layout 2, video (v9 `.hv`): copy on the start side, three films playing
 * on the end side. Films play muted only while the hero is in view and motion is allowed.
 */
// The admin's small heading was the eyebrow, no longer shown on the home page (owner 2026-12-29).
export function HeroVideo({ heading: _heading, title, subtitle }: { heading: string | null; title?: TextPart[]; subtitle?: string | null }) {
  const t = useSapilCopy();
  const { slides, isReady } = useShopableVideo();
  const { ref, setRef, inView } = useInView<HTMLDivElement>(0.2);
  const films = slides.filter((s) => videoOf(s)).slice(0, 3);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const play = inView && !prefersReducedMotion();
    box.querySelectorAll("video").forEach((v) => {
      if (play) void v.play().catch(() => {});
      else v.pause();
    });
  }, [inView, films.length, ref]);

  if (isReady && !films.length) return null;

  return (
    <section aria-label={t("home.heroVideoLabel")} className="pt-[24px] pb-[16px] max-900:pt-[16px] max-900:pb-[8px]">
      <Wrap>
        <div
          ref={setRef}
          className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-[48px] items-center bg-[linear-gradient(135deg,var(--sapil-p-lilac)_0%,var(--sapil-p-pink)_60%,var(--sapil-p-peach)_100%)] rounded-[32px] py-[48px] pe-[48px] ps-[56px] min-h-[min(680px,calc(100svh-190px))] overflow-hidden max-900:grid-cols-1 max-900:pt-[28px] max-900:px-[20px] max-900:pb-[24px] max-900:gap-[24px] max-900:rounded-[24px] max-900:min-h-0"
        >
          <div>
            <p className="font-sapil-display text-[18px] max-749:text-[16px] font-[500] !leading-[1.15] !tracking-[.02em] mb-[12px] [text-wrap:balance]">
              {title?.length ? (
                <TitleParts parts={title} />
              ) : (
                <>
                  {t("home.heroVideoTitle")} <span className="font-sapil-serif">{t("home.heroVideoAccent")}</span>
                </>
              )}
            </p>
            <p className="text-[15px] text-sapil-ink-2 max-w-[40ch] mb-[28px]">{subtitle ? <ContentText>{subtitle}</ContentText> : t("home.heroVideoText")}</p>
            <div className="flex gap-[10px] flex-wrap">
              <Button href="/products" LinkComponent={SapilLink}>
                {t("home.heroVideoCta")}
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-[18px] items-center max-900:grid-cols-none max-900:grid-flow-col max-900:auto-cols-[62%] max-900:overflow-x-auto max-900:snap-x max-900:snap-mandatory max-900:[scrollbar-width:none] max-900:-mx-[20px] max-900:pt-[12px] max-900:px-[20px] max-900:pb-[4px]">
            {(films.length ? films : Array.from({ length: 3 }, () => null)).map((slide, i) => (
              <div
                key={slide?.productId ?? i}
                className={cx(
                  "relative aspect-[9/16] rounded-[26px] overflow-hidden bg-sapil-sand shadow-[0_30px_60px_-30px_rgba(120,70,110,.45)] max-900:snap-start",
                  i === 1 && "[transform:translateY(-18px)_scale(1.06)] z-[1] max-900:[transform:none]",
                  !slide && "loading-shape",
                )}
              >
                {slide ? (
                  <>
                    <video
                      muted
                      loop
                      playsInline
                      preload="none"
                      poster={resolveCatalogImageUrl(slide.image) ?? undefined}
                      src={videoOf(slide) ?? undefined}
                      aria-label={t("home.filmLabel", { name: slide.name })}
                      className="w-full h-full object-cover block"
                    />
                    {slide.slug ? (
                      <SapilLink href={`/products/${slide.slug}`} className={cx(SHOP_PILL, "!left-[10px] !right-[10px] !bottom-[10px] !text-[12px]")}>
                        <span>
                          {slide.name}
                          {/* This shopper's price (the one rule, D56). */}
                          <SapilShopperPrice product={shopableDisplayInput(slide)} prefix=" · " />
                        </span>
                      </SapilLink>
                    ) : null}
                  </>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </Wrap>
    </section>
  );
}

/**
 * Instagram reels (v9 `.social`): phone-style reels; the focused one plays (muted,
 * only while the row is in view and motion is allowed), then hands over to the next.
 */
export function HomeReels({ heading: _heading, title, subtitle }: { heading: string | null; title?: TextPart[]; subtitle?: string | null }) {
  const t = useSapilCopy();
  const headingId = useId();
  const { slides, isReady } = useShopableVideo();
  const reels = slides.filter((s) => videoOf(s));
  const { ref, setRef, inView } = useInView<HTMLDivElement>(0.35);
  const [k, setK] = useState(0);
  const [sound, setSound] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [userPlay, setUserPlay] = useState(false);
  const videos = useRef<Array<HTMLVideoElement | null>>([]);
  const settle = useRef<number | null>(null);
  const hover = useRef<number | null>(null);
  const brand = useBrand();
  // The brand's Instagram from SEO Management → Brand identity (UAE-G456).
  const instagram = useBrandSocialLinks().find((link) => link.network === "instagram")?.url ?? null;

  const scrollToReel = (n: number) => {
    const row = ref.current;
    const el = row?.children[n] as HTMLElement | undefined;
    if (!row || !el) return;
    const pad = parseFloat(getComputedStyle(row).paddingInlineStart) || 0;
    const rtl = getComputedStyle(row).direction === "rtl";
    const left = rtl ? -(row.scrollWidth - el.offsetLeft - el.offsetWidth - pad) : el.offsetLeft - pad;
    row.scrollTo({ left, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const focus = (n: number, scroll = true) => {
    const next = ((n % reels.length) + reels.length) % reels.length;
    videos.current[k]?.pause();
    const v = videos.current[next];
    if (v) v.currentTime = 0;
    setK(next);
    if (scroll) scrollToReel(next);
  };

  useEffect(() => {
    const v = videos.current[k];
    videos.current.forEach((other, i) => {
      if (i !== k) other?.pause();
    });
    if (!v) return;
    v.muted = !sound;
    if ((inView && !prefersReducedMotion()) || userPlay) {
      v.preload = "auto";
      void v.play().catch(() => {});
    } else v.pause();
  }, [k, inView, sound, userPlay]);

  useEffect(
    () => () => {
      if (settle.current) window.clearTimeout(settle.current);
      if (hover.current) window.clearTimeout(hover.current);
    },
    [],
  );

  if (!isReady || !reels.length) return null;

  const onScroll = () => {
    if (settle.current) window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const row = ref.current;
      if (!row) return;
      const start = row.getBoundingClientRect();
      const rtl = getComputedStyle(row).direction === "rtl";
      const pad = parseFloat(getComputedStyle(row).paddingInlineStart) || 0;
      let best = k;
      let gap = Infinity;
      Array.from(row.children).forEach((child, i) => {
        const r = (child as HTMLElement).getBoundingClientRect();
        const d = rtl ? Math.abs(start.right - pad - r.right) : Math.abs(r.left - start.left - pad);
        if (d < gap) {
          gap = d;
          best = i;
        }
      });
      if (best !== k) focus(best, false);
    }, 140);
  };

  const follow = instagram ? (
    <Button href={instagram} LinkComponent={SapilLink} className="[&_svg]:w-[18px] [&_svg]:h-[18px]">
      <InstagramIcon />
      {t("home.reelsFollow")}
    </Button>
  ) : null;
  // One reel has nowhere to go: no arrows.
  const controls = reels.length < 2 ? null : (
    <RailControls
      atStart={false}
      atEnd={false}
      prev={() => focus(k - 1)}
      next={() => focus(k + 1)}
      prevLabel={t("home.reelPrev")}
      nextLabel={t("home.reelNext")}
    />
  );

  return (
    <section
      id="social"
      aria-labelledby={headingId}
      className={`${HOME_SECTION_PAD} overflow-hidden bg-[linear-gradient(135deg,var(--sapil-p-lilac)_0%,var(--sapil-p-pink)_50%,var(--sapil-p-butter)_100%)]`}
    >
      <Wrap>
        <SectionHead
          as="p"
          id={headingId}
          {...sectionTitleProps(title, t("home.reelsTitle"), t("home.reelsAccent"))}
          description={subtitle ?? undefined}
          actions={
            <div className="flex gap-[16px] items-center flex-wrap">
              {follow}
              {/* No arrows on phones: the reels are swiped (owner 2026-12-30). */}
              <div className={RAIL_HEAD_DESKTOP_ONLY}>{controls}</div>
            </div>
          }
        />
      </Wrap>
      <div
        ref={setRef}
        onScroll={onScroll}
        role="region"
        aria-roledescription={t("home.carousel")}
        aria-label={t("home.reelsLabel")}
        className="relative flex items-center gap-[28px] overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pt-[24px] pb-[24px] px-[max(var(--sapil-gut),calc((100vw-var(--sapil-wrap))/2+var(--sapil-gut)))] scroll-px-[max(var(--sapil-gut),calc((100vw-var(--sapil-wrap))/2+var(--sapil-gut)))] max-900:gap-[16px] max-900:pt-[20px] max-900:pb-[20px] max-900:px-sapil-gut max-900:scroll-px-sapil-gut"
      >
        {reels.map((slide, i) => {
          const on = i === k;
          return (
            <article
              key={slide.productId}
              aria-label={t("home.reelOf", { n: i + 1, total: reels.length, name: slide.name })}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("a,button")) return;
                if (!on) {
                  focus(i);
                  return;
                }
                // The playing film answers a click too, not only its button (owner 2027-01-01): play / pause.
                const v = videos.current[i];
                if (!v) return;
                if (v.paused) {
                  setUserPlay(true);
                  void v.play().catch(() => {});
                } else v.pause();
              }}
              // With a mouse, resting on a reel plays it (so reels at the row's end play too).
              onMouseEnter={() => {
                if (on || !canHover()) return;
                if (hover.current) window.clearTimeout(hover.current);
                hover.current = window.setTimeout(() => focus(i, false), 250);
              }}
              onMouseLeave={() => {
                if (hover.current) window.clearTimeout(hover.current);
              }}
              className={cx(
                "relative [--phone-h:clamp(320px,calc((var(--sapil-fit-h)-133px)/1.04),560px)] flex-[0_0_calc(var(--phone-h)*0.482)] h-[var(--phone-h)] bg-black rounded-[40px] p-[4px] text-start snap-start origin-left rtl:origin-right [transition:transform_.55s_var(--sapil-ease),opacity_.4s,box-shadow_.4s] max-900:flex-[0_0_230px] max-900:h-[470px] max-900:rounded-[36px]",
                // A real iPhone (owner 2026-12-30): a thin dark edge and the Dynamic Island, not a thick white frame.
                "before:content-[''] before:absolute before:top-[12px] before:left-1/2 before:w-[68px] before:h-[20px] before:-ml-[34px] before:rounded-full before:bg-black before:z-[5]",
                on
                  ? "[transform:scale(1.04)] opacity-100 cursor-pointer shadow-[0_2px_4px_rgba(90,60,90,.06),0_40px_80px_-30px_rgba(120,70,110,.5)]"
                  : "[transform:scale(.9)] opacity-[.85] hover:opacity-100 cursor-pointer shadow-[0_2px_4px_rgba(90,60,90,.05),0_24px_50px_-30px_rgba(120,70,110,.4)]",
              )}
            >
              <div className="relative h-full rounded-[36px] overflow-hidden bg-sapil-sand max-900:rounded-[32px]">
                <video
                  ref={(el) => {
                    videos.current[i] = el;
                  }}
                  muted
                  playsInline
                  preload={i === 0 ? "metadata" : "none"}
                  poster={resolveCatalogImageUrl(slide.image) ?? undefined}
                  src={videoOf(slide) ?? undefined}
                  aria-label={t("home.reelVideoLabel", { name: slide.name })}
                  onPlay={() => on && setPlaying(true)}
                  onPause={() => on && setPlaying(false)}
                  onEnded={() => on && focus(k + 1)}
                  className="w-full h-full object-cover block bg-sapil-sand"
                />
                <div className="absolute top-[44px] left-[12px] right-[12px] flex items-center gap-[8px] z-[4] text-sapil-white text-[13px] font-[500] [text-shadow:0_1px_6px_rgba(0,0,0,.35)]">
                  {/* Sapil's Instagram picture (owner 2026-12-30): the white "Since 1997" logo on black; no name beside it. */}
                  <span className="w-[34px] h-[34px] rounded-full bg-black grid place-items-center shadow-[0_0_0_2px_rgba(255,255,255,.85)] flex-none">
                    {/* eslint-disable-next-line @next/next/no-img-element -- tiny brand mark */}
                    <img src={brand.logo.footerSrc ?? brand.logo.src} alt="" className="w-[26px] h-auto" />
                  </span>
                  <small className="ms-auto text-[11px] font-[500] tracking-[.06em] bg-[rgba(255,255,255,.25)] backdrop-blur-[6px] rounded-full py-[3px] px-[9px]">
                    {t("home.reelTag")}
                  </small>
                </div>
                <button
                  type="button"
                  tabIndex={on ? 0 : -1}
                  aria-label={sound ? t("home.reelMute") : t("home.reelSound")}
                  onClick={() => setSound((s) => !s)}
                  className={cx(
                    "absolute top-[86px] end-[12px] z-[4] w-[34px] h-[34px] rounded-full bg-[rgba(255,255,255,.28)] backdrop-blur-[6px] text-sapil-white grid place-items-center [transition:opacity_.3s,background_.2s] hover:bg-[rgba(255,255,255,.45)] [&_svg]:w-[18px] [&_svg]:h-[18px]",
                    on ? "opacity-100" : "opacity-0 pointer-events-none",
                  )}
                >
                  {sound ? <SoundIcon /> : <MutedIcon />}
                </button>
                <button
                  type="button"
                  tabIndex={on ? 0 : -1}
                  aria-label={on && playing ? t("home.reelPause") : t("home.reelPlay")}
                  onClick={() => {
                    if (!on) {
                      focus(i);
                      return;
                    }
                    const v = videos.current[i];
                    if (!v) return;
                    if (v.paused) {
                      setUserPlay(true);
                      void v.play().catch(() => {});
                    } else v.pause();
                  }}
                  className={cx(
                    "absolute left-1/2 top-[44%] w-[60px] h-[60px] -mt-[30px] -ml-[30px] rounded-full bg-[rgba(255,255,255,.9)] text-sapil-accent grid place-items-center z-[4] shadow-[0_10px_24px_-10px_rgba(0,0,0,.4)] [transition:opacity_.3s,transform_.3s_var(--sapil-ease)] [&_svg]:w-[22px] [&_svg]:h-[22px] [&_svg]:ml-[3px]",
                    on && playing && "opacity-0 [transform:scale(.6)] focus-visible:opacity-100",
                  )}
                >
                  <PlayIcon />
                </button>
                <div
                  aria-hidden="true"
                  className={cx(
                    "absolute end-[12px] bottom-[118px] z-[4] flex flex-col gap-[16px] text-sapil-white [filter:drop-shadow(0_1px_4px_rgba(0,0,0,.4))] [transition:opacity_.3s] [&_svg]:w-[24px] [&_svg]:h-[24px]",
                    on ? "opacity-100" : "opacity-0",
                  )}
                >
                  <HeartIcon />
                  <ChatIcon />
                  <SendIcon />
                </div>
                {slide.slug ? (
                  <SapilLink href={`/products/${slide.slug}`} tabIndex={on ? 0 : -1} className={cx(SHOP_PILL, "!justify-start ps-[6px]")}>
                    {/* The bottle beside "Shop …" (owner 2026-12-30), so the film leads to a product you can see. */}
                    {slide.image ? (
                      <span className="relative w-[32px] h-[32px] flex-none rounded-full bg-[var(--sapil-stone)] overflow-hidden">
                        <MediaImage src={resolveCatalogImageUrl(slide.image) ?? slide.image} alt="" fill sizes="32px" className="object-contain p-[2px]" />
                      </span>
                    ) : null}
                    <span className="min-w-0 truncate">{t("home.reelShop", { name: slide.name })}</span>
                  </SapilLink>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
