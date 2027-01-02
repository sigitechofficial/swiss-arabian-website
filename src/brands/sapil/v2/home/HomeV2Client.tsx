"use client";

import { v2Colour } from "../shared/v2Tokens";
import { tidyCardLabel } from "@/features/checkout/utils/acceptedCards";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import type { Markdown } from "@/features/catalog/utils/priceSummary";
import { V2Deal, V2Price, useV2FromPrice } from "../shared/V2Price";
import { V2Footer } from "../shared/V2Footer";
import { attachScrollStops } from "../shared/scrollStops";
import { leaveAtTop } from "../shared/leaveAtTop";
import { V2ShopHeader } from "../shop/V2ShopFrame";
import { bottleTones, ownBottleColour } from "../shared/bottleTones";
import { designSlug } from "../shared/loadV2Products";
import { usePublishedHome, type CmsHomeInitial } from "@/features/cms/hooks/usePublishedHome";
import { cmsMoods, cmsMore, cmsTrend, cmsWorlds, type CmsBottle } from "./cmsLanding";
import { HomeV2More } from "./HomeV2More";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { SapilLink } from "../../components/shared/SapilLink";
import { useSapilPrice } from "../../components/shared/useSapilPrice";
import { useMarketSettings } from "@/features/markets/hooks/useMarketSettings";
import { useBrandName } from "@/lib/storefront/StorefrontHostProvider";
import { useNewsletterSignup } from "@/features/newsletter/hooks/useNewsletterSignup";
import { useHydrated } from "@/hooks/useHydrated";
import {
  BEST_SELLERS,
  HAS_CAMPAIGN,
  FACES,
  HERO_SHELVES,
  LAUNCHES,
  MOODS,
  NOTES,
  SOCIETY,
  SOCIETY_EIGHT,
  SOCIETY_STAGES,
  STORY_CHIPS,
  V2_ASSETS,
  V2_PRODUCTS,
  V2_SET_SLUG,
  WORLDS,
  boxShot,
  campaign,
  cutout,
  pad2,
} from "./homeV2Data";

export type V2Product = {
  /** Catalogue product id: this shopper's price (automatic discounts) is asked by it. */
  id: string;
  slug: string;
  name: string;
  price: number | null;
  currency: string | null;
  markdown: Markdown | null;
  sellable: boolean;
  /** The catalogue's main photo: a collection without a campaign photo shows its first bottle's. */
  image: string | null;
  /** The admin's bottle colour (#rrggbb): the landing's launch, Society, panel and chip colours follow it. */
  bottleColor: string | null;
};

type Props = {
  products: Record<string, V2Product>;
  /** The market's published homepage (Website → Homepage), read by the server: the admin's content. */
  home?: CmsHomeInitial | null;
};

const LOGO = `${V2_ASSETS}/logo.svg`;
/** Phones and small tablets (homeV2.css / v2Shop.css 860px layouts): native touch scroll, no "hold" pins, shorter
 *  pinned scenes, Shop by mood without its pinned scroll (owner 2026-12-30: smoother, less jerky, mobile first). */
const IS_PHONE = () => typeof window !== "undefined" && matchMedia("(max-width: 860px)").matches;
const STAGE_KEYS = ["topNotes", "heartNotes", "baseNotes"] as const;

const Arrow = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

/** The design's hero shelf depth per bottle (it used a random 0.6–1.2): fixed, so server and browser agree. */
const depth = (k: number) => (0.6 + ((k * 37) % 60) / 100).toFixed(2);

export function HomeV2Client({ products, home }: Props) {
  const t = useSapilCopy();
  const tk = (key: string, values?: Record<string, string | number>) => t(`homeV2.${key}` as SapilCopyKey, values);
  const money = useSapilPrice();
  const settings = useMarketSettings();
  const brandName = useBrandName();
  // The market's cards (Admin > Payments, D218), never a list written here.
  const { paymentBadgeGroups, paymentBadgeNames } = useSiteIntegrations();
  const shopCopy = useShopCopy();
  const cardsLine = paymentBadgeGroups.cards.map((code) => paymentBadgeNames[code] || tidyCardLabel(code)).join(shopCopy("checkout.pay.cardSeparator"));
  const hydrated = useHydrated();
  const newsletter = useNewsletterSignup({ source: "home", consentText: tk("newsSub") });

  const P = (i: number): V2Product | null => products[V2_PRODUCTS[i]?.slug] ?? null;
  // A bottle's light wash from the admin's bottle colour; the design's own colour while the product has none.
  const tone = (i: number, fallback: string) => bottleTones(ownBottleColour(V2_PRODUCTS[i]?.slug ?? "", P(i)?.bottleColor))?.pastel ?? fallback;
  // The page's products do not change after it loads: the colour lists are worked out once.
  const launchBgs = useMemo(() => LAUNCHES.map((l) => bottleTones(ownBottleColour(V2_PRODUCTS[l.i]?.slug ?? "", products[V2_PRODUCTS[l.i]?.slug]?.bottleColor))?.pastel ?? l.bg), [products]);
  const societyBgs = useMemo(() => SOCIETY.map((c) => bottleTones(ownBottleColour(V2_PRODUCTS[c.i]?.slug ?? "", products[V2_PRODUCTS[c.i]?.slug]?.bottleColor))?.pastel ?? c.bg), [products]);
  const ratio = (i: number) => V2_PRODUCTS[i]?.ratio ?? 1;
  const name = (i: number) => P(i)?.name ?? "";
  // The product's real address (the live shop's handle on dev and production), else the design's.
  const href = (i: number) => `/products/${P(i)?.slug ?? V2_PRODUCTS[i].slug}`;
  const priceH = (i: number) => <V2Price product={P(i)} />;
  const bottle = (i: number, cls = "") => (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={cls} style={{ "--r": Math.min(ratio(i), 1) } as CSSProperties} src={cutout(i)} alt={name(i)} loading="lazy" />
  );

  // ——— content from the admin's homepage (Website → Homepage; Design 2 changes the layout only) ———
  // The homepage the server read for this market, then the shopper's language once the browser knows it.
  const published = usePublishedHome(home ?? null);
  const adminSections = published.status === "ready" ? published.data.sections : (home?.data.sections ?? null);
  const cWorlds = useMemo(() => cmsWorlds(adminSections), [adminSections]);
  const cTrend = useMemo(() => cmsTrend(adminSections), [adminSections]);
  const cMoods = useMemo(() => cmsMoods(adminSections), [adminSections]);
  // Shoppable videos, reviews, our story and subscription plans after the design's own sections, as the admin
  // orders them (owner 2027-01-02); plans only where the brand sells subscriptions.
  const cMore = useMemo(
    () => cmsMore(adminSections).filter((m) => m.kind !== "plans" || brandFeatureEnabled("subscriptions")),
    [adminSections],
  );
  const moreKey = cMore.map((m) => m.kind).join(",");
  // An admin product: its price and stock from the page's catalogue read, its real address.
  const CP = (b: CmsBottle): V2Product | null => products[designSlug(b.slug)] ?? null;
  const cHref = (b: CmsBottle) => `/products/${CP(b)?.slug ?? b.slug}`;
  // A best seller's photo: the design's lifestyle shot when the bottle has one, else the admin product's photo.
  const cScene = (b: CmsBottle) => {
    const i = V2_PRODUCTS.findIndex((d) => d.slug === designSlug(b.slug));
    return i >= 0 && HAS_CAMPAIGN.has(i) ? campaign(i) : (b.image ?? b.images[0] ?? "");
  };
  // Catalogue photos leave room around the bottle: drawn 1.3× as tall as a design cut-out's box, so both stand alike.
  const cBottle = (b: CmsBottle, cls = "") =>
    b.image ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={`cat ${cls}`} style={{ "--r": 1.3 } as CSSProperties} src={b.image} alt={b.name} loading="lazy" />
    ) : null;
  // Shop by mood, from the admin when it has moods: each keeps the design's person and colour in turn.
  const moodView = useMemo(
    () =>
      cMoods
        ? cMoods.map((m, j) => {
            const look = MOODS.find((d) => d.key === m.name.toLowerCase()) ?? MOODS[j % MOODS.length];
            return { key: m.key, look: look.key, color: look.color, name: m.name, line: m.line, photo: m.image, cms: m.bottles as CmsBottle[] | null, items: [] as readonly number[] };
          })
        : MOODS.map((d) => ({ key: d.key, look: d.key, color: d.color, name: "", line: "", photo: null as string | null, cms: null as CmsBottle[] | null, items: d.items })),
    [cMoods],
  );
  const MN = moodView.length;

  // The market's own promises (Markets → delivery; After-sales → return window), never typed.
  const freeDeliveryThreshold =
    settings.freeDeliveryThreshold != null && settings.currencyCode ? money(settings.freeDeliveryThreshold, settings.currencyCode) : null;

  // ——— scene state (the design's setL / setS / setN / setM) ———
  const [lCur, setLCur] = useState(0);
  const [boxOn, setBoxOn] = useState(false);
  const [soc, setSoc] = useState<[number, number]>([0, 0]);
  const [nCur, setNCur] = useState(0);
  const [mCur, setMCur] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const prev = useRef({ l: -1, s: [-1, -1] as [number, number], m: -1, n: -1 });

  const set = products[V2_SET_SLUG] ?? null;
  const launch = LAUNCHES[lCur];
  const socCh = SOCIETY[soc[0]];
  const note = NOTES[nCur];
  const mood = moodView[Math.min(mCur, MN - 1)];
  const stageNotes = (i: number, s: number) => tk(`launch${i}${["Top", "Heart", "Base"][s]}`);

  // ——— the design's script: smooth scroll, pinned scenes, hero parallax, marquees ———
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    // Pins swap in a frame early, so a pinned scene never jumps as it starts.
    ScrollTrigger.defaults({ anticipatePin: 1 });
    const PHONE = IS_PHONE();
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const TOUCH = matchMedia("(hover:none)").matches;
    const $ = (id: string) => el.querySelector<HTMLElement>(`#${id}`);
    // The landing page always opens on its first section (owner 2026-12-31): a reload never brings back the last
    // scroll spot (the pinned scenes' spacers would land it mid-scene); a #section link still goes there.
    // ScrollTrigger writes the browser's setting back on every refresh, so it is told through its own call.
    const restore = history.scrollRestoration;
    ScrollTrigger.clearScrollMemory("manual");
    if (!location.hash) scrollTo(0, 0);
    let lenis: Lenis | null = null;
    const raf = (time: number) => lenis?.raf(time * 1000);
    if (!RM) {
      // Smooth wheel on desktop, a little quicker than the design's 0.06 (it trailed the wheel); touch screens keep
      // the phone's own scrolling (the design's synced touch lagged behind the finger and felt jerky).
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }
    // The header slides away while you scroll down past the hero's first screen and comes back as soon as you
    // scroll up, as the design's does (owner 2027-01-02: "match theirs").
    let lastHeadY = scrollY;
    let headHiding = false;
    const onHeadScroll = () => {
      const y = scrollY;
      // The fixed wrapper moves (the header inside it is laid out in place).
      const head = el.querySelector<HTMLElement>(".v2h")?.closest<HTMLElement>(".sv2s-top") ?? el.querySelector<HTMLElement>(".v2h");
      if (head) {
        if (y > lastHeadY + 4 && y > 400) headHiding = true;
        else if (y < lastHeadY - 4 || y < 400) headHiding = false;
        head.classList.toggle("hide", headHiding);
      }
      lastHeadY = y;
    };
    addEventListener("scroll", onHeadScroll, { passive: true });
    const scrollToY = (y: number, d = 2) => (lenis ? lenis.scrollTo(y, { duration: d }) : scrollTo({ top: y, behavior: RM ? "auto" : "smooth" }));
    const pinOf = (node: Element) => ScrollTrigger.getAll().find((st) => st.trigger === node && st.pin);
    const goTo = (id: string) => {
      const node = $(id);
      if (!node) return;
      const st = pinOf(node);
      scrollToY(st ? st.start : node.getBoundingClientRect().top + scrollY - 60, 2.2);
    };
    const clicks: Array<[Element, (e: Event) => void]> = [];
    el.querySelectorAll<HTMLElement>("[data-go]").forEach((a) => {
      const fn = (e: Event) => {
        e.preventDefault();
        goTo(a.dataset.go!);
      };
      a.addEventListener("click", fn);
      clicks.push([a, fn]);
    });
    const portalGo = document.querySelectorAll<HTMLElement>("#sapil-v2-footer-slot [data-go]");
    portalGo.forEach((a) => {
      const fn = (e: Event) => {
        e.preventDefault();
        goTo(a.dataset.go!);
      };
      a.addEventListener("click", fn);
      clicks.push([a, fn]);
    });

    // Snap and hold (owner 2027-01-02, "it scrolls too quickly, people skip sections"): every launch, Scent Society
    // note, collection panel and mood is a stop, as is the top of every other section (shared/scrollStops).
    const stopSources: Array<() => number[]> = [];
    // While you scroll down the header slides away, so a stop reached going down keeps no room for it.
    const headerBottom = () => (headHiding ? 0 : Math.max(0, document.querySelector<HTMLElement>(".v2h")?.getBoundingClientRect().bottom ?? 0));
    const ctx = gsap.context(() => {
      // Hero: shelves follow the pointer, the unit tilts; on scroll they fly apart and the title rises.
      const bos = gsap.utils.toArray<HTMLElement>(".shelf .bo");
      const qx = bos.map((b) => gsap.quickTo(b, "x", { duration: 1.2, ease: "power3.out" }));
      const qy = bos.map((b) => gsap.quickTo(b, "y", { duration: 1.2, ease: "power3.out" }));
      gsap.set("#unit", { transformPerspective: 1400 });
      const qUx = gsap.quickTo("#unit", "rotationY", { duration: 1.6, ease: "power3.out" });
      const qUy = gsap.quickTo("#unit", "rotationX", { duration: 1.6, ease: "power3.out" });
      const hero = $("hero")!;
      const onMove = (e: PointerEvent) => {
        if (RM) return;
        const x = e.clientX / innerWidth - 0.5;
        const y = e.clientY / innerHeight - 0.5;
        bos.forEach((b, i) => {
          const d = +b.dataset.d!;
          qx[i](x * 18 * d);
          qy[i](y * 6 * d);
        });
        qUx(x * 5);
        qUy(-y * 3);
      };
      hero.addEventListener("pointermove", onMove);
      clicks.push([hero, onMove as (e: Event) => void]);
      if (TOUCH && !RM)
        bos.forEach((b, i) => gsap.to(b.querySelector("img"), { y: -8 - (i % 3) * 3, duration: 2 + (i % 4) * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.15 }));
      gsap
        .timeline({ scrollTrigger: { trigger: "#hero", start: "top top", end: PHONE ? "+=110%" : "+=160%", pin: true, scrub: PHONE ? 0.6 : 1.2 } })
        .to(".cue", { opacity: 0, duration: 0.1 }, 0)
        .to(".hSide.l", { x: -80, opacity: 0, duration: 0.35 }, 0)
        .to(".hSide.r", { x: 80, opacity: 0, duration: 0.35 }, 0)
        .to("#sh1", { y: () => -innerHeight * 0.8, x: () => -innerWidth * 0.06, opacity: 0, duration: 1, ease: "power2.inOut" }, 0.05)
        .to("#sh2", { y: () => innerHeight * 0.8, x: () => innerWidth * 0.06, opacity: 0, duration: 1, ease: "power2.inOut" }, 0.05)
        .to(".wallLogo", { scale: 1.6, opacity: 0, duration: 0.8 }, 0.05)
        .to("#unit", { scale: 1.15, duration: 1 }, 0.05)
        .from(".hHead .ln span", { yPercent: 110, duration: 0.5, stagger: 0.08, ease: "power3.out" }, 0.35)
        .from(".hHead p", { opacity: 0, y: 20, duration: 0.3 }, 0.6)
        .to({}, { duration: 0.3 });

      // No "hold" pins on any screen (owner 2026-12-30: the full-screen holds read as empty space).

      // Our story and New faces play their effects in time once they arrive (owner 2027-01-02: with snap and hold the
      // page glides through them in under a second, so effects tied to the scroll position finished unseen):
      // the story's words light one after another as you read, the campaign photos zoom out into place one by one.
      // Scrolling back above the section resets them, so they play again on the way down.
      const words = gsap.utils.toArray<HTMLElement>("#story .w");
      const storyIn = gsap.to(words, { opacity: 1, duration: 0.5, stagger: 0.045, ease: "power1.out", paused: true });
      if (RM) storyIn.progress(1);
      else ScrollTrigger.create({ trigger: "#story", start: "top 70%", onEnter: () => storyIn.play(), onLeaveBack: () => storyIn.pause(0) });

      // New faces holds the screen for a moment on laptops while its cards keep drifting, as the design's does
      // (owner 2027-01-02: "check this section animation"). Its one stop is where the hold begins; the next notch
      // glides through the hold, so the drift is seen.
      const facesPin = PHONE ? null : ScrollTrigger.create({ trigger: "#faces", start: "top top", end: "+=55%", pin: true, anticipatePin: 1 });
      const faces = gsap.utils.toArray<HTMLElement>(".fc");
      const facePics = faces.map((c) => c.querySelector("img")).filter((i): i is HTMLImageElement => !!i);
      // The cards rise in with yPercent and drift with y: two parts of one transform, so neither cancels the other
      // (the design's reveal killed its own drift).
      const facesIn = gsap
        .timeline({ paused: true })
        .fromTo(faces, { opacity: 0, yPercent: 14 }, { opacity: 1, yPercent: 0, duration: 1.1, stagger: 0.12, ease: "power3.out" }, 0)
        .fromTo(faces.map((c) => c.querySelector(".fim")), { clipPath: "inset(12% 0% 12% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, stagger: 0.12, ease: "power3.out" }, 0);
      // The design's zoom: each campaign photo (and its poster word) starts large and settles as the page scrolls,
      // growing again on the way back up (owner 2027-01-02). It runs from the section's arrival to the end of its
      // hold, so the notch that leaves the held scene plays it too.
      if (!RM)
        facePics.forEach((pic, k) =>
          gsap.fromTo(
            pic,
            { scale: 1.22 },
            {
              scale: 1,
              ease: "none",
              scrollTrigger: {
                trigger: "#faces",
                start: `top ${95 - k * 4}%`,
                end: () => (facesPin ? facesPin.end : "bottom 30%"),
                scrub: 0.8,
              },
            },
          ),
        );
      if (RM) facesIn.progress(1);
      else ScrollTrigger.create({ trigger: "#faces", start: "top 65%", onEnter: () => facesIn.play(), onLeaveBack: () => facesIn.pause(0) });
      // The design's drift: the staggered row keeps its gentle parallax while it scrolls by.
      faces.forEach((c, k) =>
        gsap.fromTo(c, { y: () => innerHeight * (k % 2 ? 0.06 : 0.02) }, { y: () => -innerHeight * (k % 2 ? 0.06 : 0.02), ease: "none", scrollTrigger: { trigger: "#faces", start: "top bottom", end: "bottom top", scrub: 1 } }),
      );

      // New launches: one bottle per sixth of the pinned scroll.
      const lST = ScrollTrigger.create({
        trigger: "#launch",
        start: "top top",
        // A phone gives each launch a full screen and settles on the nearest one, so one swipe is one launch
        // (owner 2027-01-02: a single swipe skipped two or three). Laptops step one launch per notch (scrollStops).
        end: `+=${LAUNCHES.length * (PHONE ? 100 : 75)}%`,
        pin: true,
        snap: TOUCH
          ? { snapTo: [0, ...LAUNCHES.map((_, k) => (k + 0.5) / LAUNCHES.length), 1], duration: { min: 0.2, max: 0.5 }, delay: 0.05, ease: "power1.inOut" }
          : undefined,
        onUpdate: (s) => setLCur(Math.min(LAUNCHES.length - 1, Math.floor(s.progress * LAUNCHES.length))),
      });
      stopSources.push(() => LAUNCHES.map((_, k) => lST.start + ((lST.end - lST.start) * (k + 0.5)) / LAUNCHES.length));
      el.querySelectorAll<HTMLElement>("#lTh button").forEach((b, k) => {
        const fn = () => scrollToY(lST.start + ((lST.end - lST.start) * (k + 0.5)) / LAUNCHES.length, 1.6);
        b.addEventListener("click", fn);
        clicks.push([b, fn]);
      });

      // The Scent Society: 4 bottles × 3 note stages, then the closing screen.
      const sST = ScrollTrigger.create({
        trigger: "#society",
        start: "top top",
        end: PHONE ? "+=440%" : "+=760%",
        pin: true,
        onUpdate: (s) => {
          const v = Math.min(0.999, s.progress / 0.88) * 12;
          const st = Math.floor(v);
          setSoc((cur) => (cur[0] === Math.floor(st / 3) && cur[1] === st % 3 ? cur : [Math.floor(st / 3), st % 3]));
          const endOn = s.progress > 0.9;
          const mark = sST as unknown as { _e?: boolean };
          if (endOn !== mark._e) {
            mark._e = endOn;
            gsap.to("#sEnd", { autoAlpha: endOn ? 1 : 0, duration: 0.7 });
            if (endOn && !RM) gsap.fromTo("#eight img", { y: -160, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: "bounce.out", stagger: 0.07 });
          }
        },
      });

      // Twelve note stages over 88% of the pin, then the closing screen.
      stopSources.push(() => [...Array.from({ length: 12 }, (_, k) => sST.start + (sST.end - sST.start) * 0.88 * ((k + 0.5) / 12)), sST.start + (sST.end - sST.start) * 0.95]);

      // Collections: the track walks sideways while the section is pinned.
      const wtrack = $("wtrack")!;
      const wps = Array.from(wtrack.children) as Array<HTMLElement & { _tl?: gsap.core.Tween & { _on?: number } }>;
      const playPanels = () => {
        const sx = -Number(gsap.getProperty(wtrack, "x"));
        wps.forEach((p, k) => {
          if (p._tl && !p._tl._on && k * innerWidth - sx < innerWidth * 0.55) {
            p._tl._on = 1;
            if (RM) p._tl.progress(1);
            else p._tl.play();
          }
        });
      };
      // The walk is exactly the last panel's place (the track's scroll width also counts content that spills past a
      // panel, which put every panel a few pixels further off each step).
      const walk = () => wps[wps.length - 1]?.offsetLeft ?? 0;
      const wTween = gsap.timeline({
        scrollTrigger: {
          trigger: "#worlds",
          start: "top top",
          end: () => `+=${walk() * 1.15}`,
          pin: true,
          scrub: 1.2,
          invalidateOnRefresh: true,
          onUpdate: (s) => {
            playPanels();
            const n = $("wNum");
            if (n) n.textContent = `${pad2(Math.min(wps.length, Math.round(Math.max(0, Math.min(1, (s.progress - 0.05) / 0.9)) * (wps.length - 1)) + 1))} / ${pad2(wps.length)}`;
          },
        },
      });
      wTween.eventCallback("onUpdate", playPanels);
      // One stop per panel: a pause of 0.06, the walk (1), a pause of 0.06.
      stopSources.push(() => {
        const t = wTween.scrollTrigger;
        if (!t) return [];
        const n = Math.max(1, wps.length - 1);
        return wps.map((_, k) => t.start + (t.end - t.start) * ((0.06 + k / n) / 1.12));
      });
      wTween.to({}, { duration: 0.06 }).to(wtrack, { x: () => -walk(), ease: "none", duration: 1 }).to({}, { duration: 0.06 });
      wps.forEach((p) => {
        const im = p.querySelector(".wImg img");
        if (im && !p.querySelector(".wImg.none"))
          gsap.fromTo(im, { scale: 1.08, xPercent: 2 }, { scale: 1, xPercent: 0, ease: "none", scrollTrigger: { trigger: p, containerAnimation: wTween, start: "left right", end: "right left", scrub: true } });
        p._tl = gsap.from(p.querySelectorAll(".line .bt"), { y: 120, rotationY: -70, opacity: 0, stagger: 0.12, duration: 1.3, ease: "power3.out", paused: true });
        gsap.from(p.querySelector(".wTx h3"), { xPercent: 20, opacity: 0, ease: "none", scrollTrigger: { trigger: p, containerAnimation: wTween, start: "left 85%", end: "left 30%", scrub: 1 } });
      });
      ScrollTrigger.create({ trigger: "#worlds", start: "top 55%", onEnter: () => playPanels() });


      // Shop by mood: one person per sixth of the pinned scroll, on phones too (owner 2027-01-02: the design's
      // phone version, the six people in a row under the mood, "looks so much better" than the pills we had).
      // A touch screen settles on the nearest mood, so one swipe is one mood.
      {
        const mST = ScrollTrigger.create({
          trigger: "#moods",
          start: "top top",
          end: "+=380%",
          pin: true,
          snap: TOUCH ? { snapTo: [0, ...Array.from({ length: MN }, (_, k) => (k + 0.5) / MN), 1], duration: { min: 0.2, max: 0.5 }, delay: 0.05, ease: "power1.inOut" } : undefined,
          onUpdate: (s) => setMCur(Math.min(MN - 1, Math.floor(s.progress * MN))),
        });
        stopSources.push(() => Array.from({ length: MN }, (_, k) => mST.start + ((mST.end - mST.start) * (k + 0.5)) / MN));
        el.querySelectorAll<HTMLElement>(".mod").forEach((m, k) => {
          const fn = () => scrollToY(mST.start + ((mST.end - mST.start) * (k + 0.5)) / 6, 1.5);
          m.addEventListener("click", fn);
          clicks.push([m, fn]);
        });
        gsap.from(".mod", { yPercent: 30, opacity: 0, stagger: 0.08, duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: "#moods", start: "top 70%" } });
      }

      const mqs = ["mq1", "mq2"].map((id, k) => ({
        el: $(id)!,
        tw: gsap.fromTo(`#${id}`, { xPercent: k ? -50 : 0 }, { xPercent: k ? 0 : -50, duration: 60, ease: "none", repeat: -1 }),
      }));
      if (RM) mqs.forEach((m) => m.tw.pause());
      ScrollTrigger.create({
        trigger: "#trend",
        start: "top bottom",
        end: "bottom top",
        onUpdate: (s) => {
          if (RM) return;
          const v = gsap.utils.clamp(-6, 6, s.getVelocity() / 300);
          mqs.forEach((m) => gsap.to(m.tw, { timeScale: 1 + Math.abs(v), duration: 0.4, overwrite: true }));
          gsap.to(".mq .tc", { skewX: -v * 1.2, duration: 0.4, overwrite: true });
        },
      });
      mqs.forEach((m) => {
        const on = () => gsap.to(m.tw, { timeScale: 0.15, duration: 0.5 });
        const off = () => gsap.to(m.tw, { timeScale: 1, duration: 0.5 });
        m.el.addEventListener("pointerenter", on);
        m.el.addEventListener("pointerleave", off);
        clicks.push([m.el, on], [m.el, off]);
      });

      ScrollTrigger.batch(".rv", { start: "top 90%", onEnter: (b) => gsap.to(b, { y: 0, opacity: 1, duration: RM ? 0 : 1.2, ease: "power3.out", stagger: 0.07, overwrite: true }) });

      // Progress bar, back-to-top, dots, section hints.
      const prog = $("prog")!;
      const toTop = $("toTop")!;
      const navA = Array.from(el.querySelectorAll<HTMLElement>("header nav a"));
      const dotB = Array.from(el.querySelectorAll<HTMLElement>("#dots button"));
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (s) => {
          prog.style.transform = `scaleX(${s.progress})`;
          const y = scrollY;
          toTop.classList.toggle("on", y > innerHeight * 1.2);
        },
      });
      let hintTimer = 0;
      el.querySelectorAll<HTMLElement>("main section[data-name], section[data-name]").forEach((s) =>
        ScrollTrigger.create({
          trigger: s,
          start: "top 50%",
          end: () => {
            const st = pinOf(s);
            return st ? `+=${st.end - st.start + s.offsetHeight * 0.5}` : "bottom 50%";
          },
          onToggle: (tr) => {
            if (!tr.isActive) return;
            dotB.forEach((b) => b.classList.toggle("on", b.dataset.go === s.id));
            navA.forEach((a) => a.classList.toggle("on", a.dataset.go === s.id));
            // Touch screens have no pointer to move over the shelf: their own words where a section has them.
            const h = (TOUCH && s.dataset.hintTouch) || s.dataset.hint;
            window.clearTimeout(hintTimer);
            if (h) {
              setHint(h);
              hintTimer = window.setTimeout(() => setHint(null), 3400);
            } else setHint(null);
          },
        }),
      );
    }, el);
    // Sections that scroll normally stop in the room under the fixed header: a short one centred in it, a tall one
    // with its top just under the header. The hero stops where its title has risen.
    stopSources.push(() =>
      Array.from(el.querySelectorAll<HTMLElement>("section[data-name]")).flatMap((s) => {
        const st = pinOf(s);
        if (s.id === "hero") return st ? [0, st.end] : [0];
        if (st) {
          // A pinned scene that declares its steps (the sections after the design's: HomeV2More) stops at each,
          // one notch per step, as the launches do.
          const n = Number(s.dataset.steps) || 0;
          if (n) return Array.from({ length: n }, (_, k) => st.start + ((st.end - st.start) * (k + 0.5)) / n);
          return s.id === "faces" ? [st.start] : [];
        }
        const r = s.getBoundingClientRect();
        const head = headerBottom();
        const room = innerHeight - head;
        const top = r.top + scrollY - head;
        // Right after a pinned scene (the hero), a short section starts under the header rather than centred, so
        // the scene's last frame does not show above it.
        const prev = s.previousElementSibling;
        const afterPin = !!prev && (prev.classList.contains("pin-spacer") || !!pinOf(prev));
        return [r.height < room && !afterPin ? top - (room - r.height) / 2 : top];
      }),
    );
    const stopsOff = lenis ? attachScrollStops(lenis, () => stopSources.flatMap((f) => f()), { key: () => headHiding }) : () => {};

    // Loader: waits for the hero bottles (at most 2.5s; the design waited up to 5s), then lifts.
    const imgs = Array.from(el.querySelectorAll<HTMLImageElement>(".shelf img"));
    const bar = el.querySelector<HTMLElement>("#loader .bar i");
    let done = 0;
    let fin = false;
    const finish = () => {
      if (fin) return;
      fin = true;
      ScrollTrigger.refresh();
      gsap.to("#loader", { yPercent: -100, duration: RM ? 0 : 1.1, ease: "power4.inOut", delay: 0.2, onComplete: () => el.querySelector("#loader")?.remove() });
      // fromTo, never from: each ends fully shown, whatever state an earlier run left (React runs
      // effects twice in development).
      if (!RM) {
        gsap.fromTo(".plank", { scaleX: 0 }, { scaleX: 1, duration: 1.3, ease: "power4.inOut", delay: 0.5, stagger: 0.12 });
        gsap.fromTo(".shelf .bo img", { y: -60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: "power4.out", delay: 1, stagger: 0.06 });
        gsap.fromTo(".hSide", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, delay: 1.4, stagger: 0.15 });
      }
    };
    const tick = () => {
      done++;
      if (bar) bar.style.width = `${(done / imgs.length) * 100}%`;
      if (done >= imgs.length) finish();
    };
    imgs.forEach((i) => (i.complete ? tick() : ((i.onload = tick), (i.onerror = tick))));
    const cap = window.setTimeout(finish, 2500);
    const onLoad = () => ScrollTrigger.refresh();
    addEventListener("load", onLoad);

    return () => {
      removeEventListener("scroll", onHeadScroll);
      el.querySelector(".v2h")?.closest(".sv2s-top")?.classList.remove("hide");
      stopsOff();
      ScrollTrigger.clearScrollMemory(restore);
      fin = true;
      imgs.forEach((i) => {
        i.onload = null;
        i.onerror = null;
      });
      window.clearTimeout(cap);
      removeEventListener("load", onLoad);
      clicks.forEach(([node, fn]) => {
        node.removeEventListener("click", fn);
        node.removeEventListener("pointermove", fn);
        node.removeEventListener("pointerenter", fn);
        node.removeEventListener("pointerleave", fn);
      });
      ctx.revert();
      if (lenis) {
        gsap.ticker.remove(raf);
        lenis.destroy();
      }
      leaveAtTop();
    };
    // The scenes are built once for the page's life, again only if the admin's moods change their number.
  }, [MN, moreKey]);

  // ——— scene changes (the design's setL, toggleBox, setS, setN, setM animations) ———
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const j = lCur;
    const p = prev.current.l;
    prev.current.l = j;
    const lbs = Array.from(el.querySelectorAll<HTMLElement>("#lStage .lb"));
    const dir = j > p ? 1 : -1;
    setBoxOn(false);
    gsap.set("#lbx", { opacity: 0, rotationY: 0 });
    if (RM) {
      lbs.forEach((b, k) => (b.style.opacity = k === j ? "1" : "0"));
      gsap.set("#lbg", { backgroundColor: v2Colour(launchBgs[j]) });
      return;
    }
    gsap.to("#lbg", { backgroundColor: v2Colour(launchBgs[j]), duration: 1.2, ease: "power2.out" });
    gsap.fromTo("#lword span", { yPercent: dir * 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: "power4.out", stagger: 0.035 });
    gsap.fromTo(["#lPn", "#lD", "#lP"], { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", stagger: 0.06 });
    if (p > -1 && lbs[p]) gsap.to(lbs[p], { y: -60 * dir, x: -140 * dir, rotation: -10 * dir, opacity: 0, rotationY: 0, duration: 0.8, ease: "power3.in", overwrite: true });
    gsap.fromTo(lbs[j], { y: 120 * dir, x: 140 * dir, rotation: 9 * dir, opacity: 0, rotationY: 0 }, { y: 0, x: 0, rotation: 0, opacity: 1, duration: 1.4, ease: "expo.out", delay: 0.15, overwrite: true });
  }, [lCur, launchBgs]);

  const toggleBox = (on: boolean) => {
    const el = root.current;
    if (!el) return;
    setBoxOn(on);
    const b = el.querySelectorAll<HTMLElement>("#lStage .lb")[lCur];
    const x = el.querySelector("#lbx");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(b, { opacity: on ? 0 : 1, rotationY: 0 });
      gsap.set(x, { opacity: on ? 1 : 0, rotationY: 0 });
      return;
    }
    gsap.to(b, { rotationY: on ? 90 : 0, opacity: on ? 0 : 1, duration: 0.55, ease: on ? "power2.in" : "power2.out", delay: on ? 0 : 0.45, transformPerspective: 900 });
    gsap.fromTo(x, { rotationY: on ? -90 : 0, opacity: on ? 0 : 1 }, { rotationY: on ? 0 : 90, opacity: on ? 1 : 0, duration: 0.55, delay: on ? 0.45 : 0, ease: on ? "power2.out" : "power2.in", transformPerspective: 900 });
  };

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [c, s] = soc;
    const [pc, ps] = prev.current.s;
    prev.current.s = [c, s];
    const wins = Array.from(el.querySelectorAll<HTMLElement>("#sWin img"));
    const sbs = Array.from(el.querySelectorAll<HTMLElement>("#sBot img"));
    const nw = wins[c * 3 + s];
    const ow = pc > -1 ? wins[pc * 3 + ps] : null;
    if (RM) {
      wins.forEach((w) => (w.style.opacity = w === nw ? "1" : "0"));
      sbs.forEach((b, k) => (b.style.opacity = k === c ? "1" : "0"));
      gsap.set("#sbg", { backgroundColor: v2Colour(societyBgs[c]) });
      return;
    }
    if (ow && ow !== nw) gsap.to(ow, { opacity: 0, duration: 0.9, ease: "power2.out" });
    gsap.fromTo(nw, { opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1, duration: 1.2, ease: "power3.out" });
    if (c !== pc) {
      gsap.to("#sbg", { backgroundColor: v2Colour(societyBgs[c]), duration: 1, ease: "power2.out" });
      if (pc > -1) gsap.to(sbs[pc], { opacity: 0, y: -30, duration: 0.5, ease: "power2.in", overwrite: true });
      gsap.fromTo(sbs[c], { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", delay: 0.1, overwrite: true });
      gsap.fromTo("#sName>*", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, ease: "power3.out" });
      gsap.fromTo("#sWin", { clipPath: "inset(50% 50% 50% 50% round 999px)" }, { clipPath: "inset(0% 0% 0% 0% round 999px)", duration: 1.2, ease: "power3.inOut" });
    }
    const sn = el.querySelector("#sNotes");
    if (sn) gsap.fromTo(sn, { y: 14, opacity: 0, clipPath: "inset(0 100% 0 0)" }, { y: 0, opacity: 1, clipPath: "inset(0 0% 0 0)", duration: 0.8, ease: "power3.out" });
  }, [soc, societyBgs]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const first = prev.current.n === -1;
    prev.current.n = nCur;
    gsap.to("#notes", { backgroundColor: v2Colour(NOTES[nCur].bg), duration: first ? 0 : 0.8 });
    const sc = el.querySelector<HTMLElement>("#nSc");
    if (sc) sc.scrollLeft = 0;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      gsap.fromTo("#nSc .bt img", { y: -90, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "bounce.out", stagger: 0.05, clearProps: "transform,opacity" });
  }, [nCur]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    prev.current.m = mCur;
    el.querySelectorAll<HTMLElement>(".mod").forEach((e, k) => {
      const on = k === mCur;
      gsap.to(e, { scale: on ? 1.08 : 0.86, filter: on ? "grayscale(0) brightness(1)" : "grayscale(1) brightness(1.12)", opacity: on ? 1 : 0.55, zIndex: on ? 5 : 1, duration: RM ? 0 : 0.9, ease: "power3.out" });
    });
    if (RM) return;
    // Settles on the sentence-case tracking of homeV2.css (owner 2026-12-30: ordinary letter spacing), not the design's .12em.
    gsap.fromTo("#mInfo h3", { letterSpacing: ".3em", opacity: 0 }, { letterSpacing: ".02em", opacity: 1, duration: 1.2, ease: "power3.out" });
    gsap.fromTo("#mInfo .mp img", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.06, ease: "power3.out", delay: 0.15 });
    gsap.fromTo("#mInfo p,#mInfo .btn", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, delay: 0.2, stagger: 0.08 });
  }, [mCur]);

  // ——— words ———
  const sections = [
    { id: "hero", key: "heroName" },
    { id: "story", key: "storyName" },
    { id: "faces", key: "facesName" },
    { id: "launch", key: "launchName" },
    { id: "society", key: "societyName" },
    { id: "worlds", key: "worldsName" },
    { id: "notes", key: "notesName" },
    { id: "moods", key: "moodsName" },
    { id: "trend", key: "trendName" },
    ...cMore.map((m) => ({ id: m.kind, key: `${m.kind}Name` })),
  ];

  const storyWords = (() => {
    const parts: ReactNode[] = [];
    tk("storyText")
      .split(/(\{chip\d\})/)
      .forEach((piece, n) => {
        const chip = /^\{chip(\d)\}$/.exec(piece);
        if (chip) {
          const c = STORY_CHIPS[Number(chip[1]) - 1];
          parts.push(
            <span key={`c${n}`} className="chip w" style={{ "--t": tone(c.i, c.tint) } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cutout(c.i)} alt="" loading="lazy" decoding="async" />
            </span>,
          );
          return;
        }
        piece.split(/(\s+)/).forEach((word, m) => {
          if (!word) return;
          parts.push(/^\s+$/.test(word) ? word : <span key={`w${n}-${m}`} className="w">{word}</span>);
        });
      });
    return parts;
  })();

  // The shop chrome's footer slot (SapilChrome): found once the page runs in the browser.
  const footSlot = hydrated ? document.getElementById("sapil-v2-footer-slot") : null;

  const footer = <V2Footer logoId="bigLogo" />;

  return (
    <div ref={root} className="sv2 sv2-page">
      <div id="loader">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt={brandName} />
          <div className="bar" aria-label={tk("loading")}>
            <i />
          </div>
        </div>
      </div>
      <div id="prog" />
      {/* The one v2 header, always on screen (owner 2026-12-30); the sections stay one click away in the dots. */}
      <V2ShopHeader overlay />
      <div id="dots" aria-label={tk("sections")}>
        {sections.map((s) => (
          <button key={s.id} type="button" data-go={s.id} aria-label={tk(s.key)}>
            <span>{tk(s.key)}</span>
            <i />
          </button>
        ))}
      </div>
      <a id="toTop" href="#hero" data-go="hero" aria-label={tk("backToTop")}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M8 13V3M4 7l4-4 4 4" /></svg>
        {tk("top")}
      </a>
      <div id="hint" className={hint ? "on" : undefined} role="status" aria-live="polite">
        <b aria-hidden="true">i</b>
        <span>{hint}</span>
      </div>

      <section id="hero" data-name={tk("heroName")} data-hint={tk("heroHint")} data-hint-touch={tk("heroHintTouch")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="wallLogo" src={LOGO} alt="" />
        <div className="hSide l">
          <h3>{tk("heroLeftTitle")}</h3>
          {tk("heroLeftText")}
          <br />
          <a href="#society" data-go="society">{tk("heroLeftLink")}</a>
        </div>
        <div className="hSide r">
          <h3>{tk("heroRightTitle")}</h3>
          {tk("heroRightText")}
          <br />
          <a href="#worlds" data-go="worlds">{tk("heroRightLink")}</a>
        </div>
        <div className="unit" id="unit">
          {HERO_SHELVES.map((row, s) => (
            <div key={s} className={`shelf s${s + 1}`} id={`sh${s + 1}`}>
              <div className="row">
                {row.map((i, k) => (
                  <div key={i} className="bo" style={{ "--r": ratio(i) } as CSSProperties} data-d={depth(s * 4 + k)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cutout(i)} alt={name(i)} fetchPriority={s === 0 ? "high" : "auto"} decoding="async" />
                  </div>
                ))}
              </div>
              <div className="plank" />
            </div>
          ))}
        </div>
        <div className="hHead">
          <h2>
            <span className="ln"><span>{tk("heroLine1")}</span></span>
            <span className="ln"><span>{tk("heroLine2")}</span></span>
            <span className="ln"><span>{tk("heroLine3")}</span></span>
          </h2>
          <p>{tk("heroSince")}</p>
        </div>
        <div className="cue">
          {tk("scroll")}
          <i />
        </div>
      </section>

      <section className="band" id="story" data-name={tk("storyName")} data-hint="">
        <div className="lab">{tk("storyLabel")}</div>
        <p id="storyP">{storyWords}</p>
      </section>

      <section className="band" id="faces" data-name={tk("facesName")} data-hint="">
        <h2 className="ttl ctr rv">{tk("facesTitle")}</h2>
        <div className="sub ctr rv">{tk("facesSub")}</div>
        <div className="fgrid" id="fgrid">
          {FACES.map(({ i, cls }) => (
            <SapilLink key={i} className={`fc ${cls}`} href={href(i)}>
              <div className="fim">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={campaign(i)} alt={tk("campaignAlt", { name: name(i) })} loading="lazy" />
              </div>
              <div className="fm">
                <span>{name(i)}</span>
                {priceH(i)}
              </div>
            </SapilLink>
          ))}
        </div>
      </section>

      <section id="launch" data-name={tk("launchName")} data-hint={tk("launchHint")}>
        <div id="lbg" style={{ background: launchBgs[0] }} />
        <div id="lword" aria-hidden="true">
          {[...tk(`launch${lCur}Word`)].map((c, k) => (
            <span key={`${lCur}-${k}`}>{c}</span>
          ))}
        </div>
        <div className="lTop">
          <h2 className="ttl">{tk("launchTitle")}</h2>
          <div className="cnt" id="lN">{tk("launchCount", { n: pad2(lCur + 1), total: pad2(LAUNCHES.length) })}</div>
        </div>
        <div className="lStage" id="lStage">
          {LAUNCHES.map(({ i }, k) => (
            <div key={i} className="lb" style={{ opacity: k === 0 ? 1 : 0 }}>
              {bottle(i)}
            </div>
          ))}
          <div className="lbx" id="lbx">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={boxShot(launch.i)} alt="" loading="lazy" decoding="async" />
          </div>
        </div>
        <div className="lBand">
          <div className="pn" id="lPn">
            <div className="fam">{tk(`launch${lCur}Family`)}</div>
            <h3>{name(launch.i)}</h3>
            <div className="tg">{tk(`launch${lCur}Tagline`)}</div>
          </div>
          <dl id="lD">
            {launch.notes ? (
              <>
                <dt>{tk("top3")}</dt>
                <dd>{stageNotes(lCur, 0)}</dd>
                <dt>{tk("heart")}</dt>
                <dd>{stageNotes(lCur, 1)}</dd>
                <dt>{tk("base")}</dt>
                <dd>{stageNotes(lCur, 2)}</dd>
              </>
            ) : null}
          </dl>
          <div className="buy">
            <div className="price" id="lP">{priceH(launch.i)}</div>
            <div className="bs">
              <button type="button" className="btn ol" id="lBox" onClick={() => toggleBox(!boxOn)}>
                {boxOn ? tk("backToBottle") : tk("seeBox")}
              </button>
              <SapilLink className="btn" id="lShop" href={href(launch.i)}>{tk("shop")}</SapilLink>
            </div>
          </div>
        </div>
        <div className="lThumbs" id="lTh">
          {LAUNCHES.map(({ i }, j) => (
            <button key={i} type="button" data-j={j} aria-label={name(i)} className={j === lCur ? "on" : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cutout(i)} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      </section>

      <section id="society" data-name={tk("societyName")} data-hint={tk("societyHint")}>
        <div id="sbg" style={{ background: societyBgs[0] }} />
        <div className="sWin" id="sWin">
          {SOCIETY.map((c) =>
            SOCIETY_STAGES.map((stage) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${c.key}-${stage}`} src={`${V2_ASSETS}/${stage}-${c.key}.webp`} alt="" loading="lazy" />
            )),
          )}
        </div>
        <div className="sBot" id="sBot">
          {SOCIETY.map((c) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={c.key} src={cutout(c.i)} alt={name(c.i)} loading="lazy" decoding="async" />
          ))}
        </div>
        <div id="leads">
          {STAGE_KEYS.map((key, j) => (
            <div key={key} className={`lead ${j === 1 ? "R" : "L"}${j === soc[1] ? " on" : ""}`} style={{ top: `calc(50% + ${[-14, 2, 16][j]}vh)` }}>
              <i />
              <div>
                <b>{tk(key)}</b>
                <span>{stageNotes(socCh.i, j)}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="sHead">
          <h2 className="ttl">{tk("societyTitle")}</h2>
          <div className="sub" id="sCh">{tk("societyBottle", { n: pad2(soc[0] + 1), total: pad2(SOCIETY.length) })}</div>
        </div>
        <div className="sName pn" id="sName" key={soc[0]}>
          <div className="fam">{tk(`launch${socCh.i}Family`)}</div>
          <h3>{name(socCh.i)}</h3>
          <div className="tg">{tk(`launch${socCh.i}Tagline`)}</div>
          <div className="sNotes" id="sNotes" key={soc[1]}>{tk("stageNotes", { stage: tk(STAGE_KEYS[soc[1]]), notes: stageNotes(socCh.i, soc[1]) })}</div>
          <div style={{ marginTop: 16, display: "flex", gap: 10, alignItems: "center" }}>
            {priceH(socCh.i)}
            <SapilLink className="btn ol" href={href(socCh.i)} style={{ minHeight: 38, padding: "0 16px" }}>{tk("shop")}</SapilLink>
          </div>
        </div>
        <div className="sStep" id="sStep">
          <span id="sStT">{tk(STAGE_KEYS[soc[1]])}</span>
          <div>
            {STAGE_KEYS.map((key, k) => (
              <i key={key} className={k <= soc[1] ? "on" : undefined} />
            ))}
          </div>
        </div>
        <div className="sEnd" id="sEnd">
          <div className="eight" id="eight">
            {SOCIETY_EIGHT.map((i) => (
              <Fragment key={i}>{bottle(i)}</Fragment>
            ))}
          </div>
          <h2 className="ttl">{tk("societyTitle")}</h2>
          <p>{tk("societyEndText")}</p>
          <V2Deal
            product={set}
            line={(price) => tk("societyDeal", { price })}
            save={(percent) => tk("societySave", { percent })}
          />
          <div className="bs">
            <SapilLink className="btn" href="/collections/the-scent-society">
              {tk("societyEnter")} <Arrow />
            </SapilLink>
            <SapilLink className="btn ol" href={`/products/${V2_SET_SLUG}`}>{tk("societyShopSet")}</SapilLink>
          </div>
        </div>
      </section>

      <section id="worlds" data-name={tk("worldsName")} data-hint={tk("worldsHint")}>
        <div className="wHead">
          <h2 className="ttl">{cWorlds?.heading || tk("worldsTitle")}</h2>
        </div>
        <div className="wNum" id="wNum" />
        <div id="wtrack">
          {/* The admin's Collection showcase when the homepage has one: each tile a panel with its photo, words and
              bottles; the panel's colour from its first bottle's colour, else the design's panel colours in turn. */}
          {cWorlds
            ? cWorlds.worlds.map((w, k) => {
                const look = WORLDS.find((d) => w.href.endsWith(d.href)) ?? WORLDS[k % WORLDS.length];
                const bg = w.bottles.map((b) => bottleTones(CP(b)?.bottleColor)?.pastel).find(Boolean) ?? look.bg;
                return (
                  <div key={w.key} className="wp" style={{ "--wc": bg } as CSSProperties}>
                    <div className="wImg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={w.photo ?? w.bottles[0]?.image ?? ""} alt={tk("worldAlt", { name: w.title })} loading="lazy" />
                    </div>
                    <div className="wTx">
                      <h3>
                        <SapilLink href={w.href} className="wLink">
                          {w.title}
                        </SapilLink>
                      </h3>
                      <WorldFrom
                        products={w.bottles.map((b) => CP(b))}
                        text={(price) => tk("worldsCount", { count: w.count ?? w.bottles.length, price })}
                      />
                      <div className="line">
                        {w.bottles.map((b) => (
                          <SapilLink key={b.slug} href={cHref(b)}>
                            <div className="bt">{cBottle(b)}</div>
                            <h4>{CP(b)?.name ?? b.name}</h4>
                            {CP(b)?.sellable ? <V2Price product={CP(b)} /> : <span className="price" style={{ color: "var(--mute)" }}>{tk("soldOut")}</span>}
                          </SapilLink>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            : WORLDS.map((w) => {
            return (
              <div key={w.key} className="wp" style={{ "--wc": tone(w.photo >= 0 ? w.photo : w.items[0], w.bg) } as CSSProperties}>
                {/* No campaign photo (Oudelicious): the first bottle's catalogue photo fills the frame, as the
                    other collections' photos do (owner 2027-01-02: the boxed cut-out looked clipped). The cut-out
                    stays only while the catalogue has no photo. */}
                <div className={`wImg${w.photo < 0 && !P(w.items[0])?.image ? " none" : ""}`}>
                  {w.photo < 0 ? (
                    P(w.items[0])?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={P(w.items[0])!.image!} alt={name(w.items[0])} loading="lazy" />
                    ) : (
                      bottle(w.items[0])
                    )
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={campaign(w.photo)} alt={tk("worldAlt", { name: tk(`world_${w.key}`) })} loading="lazy" />
                  )}
                </div>
                <div className="wTx">
                  {/* The design's title, linked to the collection's own page (the v2 collection pages). */}
                  <h3>
                    <SapilLink href={w.href} className="wLink">
                      {tk(`world_${w.key}`)}
                    </SapilLink>
                  </h3>
                  <WorldFrom products={w.items.map((i) => P(i))} text={(price) => tk("worldsCount", { count: w.items.length, price })} />
                  <div className="line">
                    {w.items.map((i) => (
                      <SapilLink key={i} href={href(i)}>
                        <div className="bt">{bottle(i)}</div>
                        <h4>{name(i)}</h4>
                        {P(i)?.sellable ? priceH(i) : <span className="price" style={{ color: "var(--mute)" }}>{tk("soldOut")}</span>}
                      </SapilLink>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="band" id="notes" data-name={tk("notesName")} data-hint={tk("notesHint")}>
        <h2 className="ttl ctr rv">{tk("notesTitle")}</h2>
        <div className="sub ctr rv">{tk("notesSub")}</div>
        <div className="nTabs" id="nTabs">
          {NOTES.map((f, j) => (
            <button key={f.key} type="button" data-j={j} className={j === nCur ? "on" : undefined} onClick={() => setNCur(j)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${V2_ASSETS}/${f.pic}.webp`} alt="" loading="lazy" decoding="async" />
              {tk(`note_${f.key}`)}
            </button>
          ))}
        </div>
        <div className="nCount" id="nCount">
          {(() => {
            const [before, after] = tk("notesCount", { count: note.items.length, note: tk(`noteLower_${note.key}`) }).split("{seeAll}");
            return (
              <>
                {before}
                <SapilLink href={note.href} style={{ borderBottom: "1px solid" }}>{tk("seeAll")}</SapilLink>
                {after}
              </>
            );
          })()}
        </div>
        <div className="nShelf">
          <div
            className="nSc"
            id="nSc"
            tabIndex={0}
            // The design's keyboard walk: the arrow keys move the shelf as its arrow buttons do (physical sides).
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              e.currentTarget.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * e.currentTarget.clientWidth * 0.8, behavior: "smooth" });
            }}
          >
            {note.items.map((i) => (
              <SapilLink key={`${nCur}-${i}`} href={href(i)}>
                <div className="bt">{bottle(i)}</div>
                <h4>{name(i)}</h4>
                {P(i)?.sellable ? priceH(i) : <span className="so">{tk("soldOut")}</span>}
              </SapilLink>
            ))}
          </div>
        </div>
        <div className="nArr">
          <button type="button" className="arw" aria-label={tk("scrollLeft")} onClick={() => root.current?.querySelector("#nSc")?.scrollBy({ left: -(root.current.querySelector<HTMLElement>("#nSc")!.clientWidth * 0.8), behavior: "smooth" })}>
            {/* Swiss Arabian's landing chevrons (owner 2027-01-02: one arrow style on the whole site). */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" className="arw" aria-label={tk("scrollRight")} onClick={() => root.current?.querySelector("#nSc")?.scrollBy({ left: root.current.querySelector<HTMLElement>("#nSc")!.clientWidth * 0.8, behavior: "smooth" })}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </section>

      <section id="moods" data-name={tk("moodsName")} data-hint={tk("moodsHint")}>
        <div className="mSwatch" id="mSw" style={{ background: mood.color }} />
        <div className="mHead">
          <h2 className="ttl">{tk("moodsTitle")}</h2>
        </div>
        <div className="mLine" id="mLine">
          {moodView.map((m, j) => {
            const label = m.name || tk(`mood_${m.look}`);
            return (
              <button key={m.key} type="button" className="mod" data-j={j} aria-label={label}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.photo ?? `${V2_ASSETS}/u/mood-${m.look}.webp`} alt={tk("moodAlt", { mood: label })} loading="lazy" decoding="async" />
              </button>
            );
          })}
        </div>
        <div className="mInfo" id="mInfo">
          <h3>{mood.name || tk(`mood_${mood.look}`)}</h3>
          <p>{mood.cms ? mood.line : tk(`moodLine_${mood.look}`)}</p>
          <div className="mp">
            {mood.cms
              ? mood.cms.slice(0, 5).map((b) => (
                  <SapilLink key={`${mCur}-${b.slug}`} href={cHref(b)} className="mpb">
                    {cBottle(b)}
                  </SapilLink>
                ))
              : mood.items.slice(0, 5).map((i) => <Fragment key={`${mCur}-${i}`}>{bottle(i)}</Fragment>)}
          </div>
          <SapilLink className="btn" href="/products">
            {mood.cms ? tk("moodShopName", { mood: mood.name }) : tk(`moodShop_${mood.look}`)} <Arrow />
          </SapilLink>
        </div>
      </section>

      <section className="band" id="trend" data-name={tk("trendName")} data-hint="">
        <h2 className="ttl ctr rv">{cTrend?.heading || tk("trendTitle")}</h2>
        <div className="sub ctr rv">{tk("trendSub")}</div>
        {cTrend
          ? [cTrend.bottles.slice(0, Math.ceil(cTrend.bottles.length / 2)), cTrend.bottles.slice(Math.ceil(cTrend.bottles.length / 2))].map((row, r) => (
              <div key={r} className="mq" id={`mq${r + 1}`}>
                {[...row, ...row].map((b, k) => (
                  <SapilLink key={`${b.slug}-${k}`} className="tc" href={cHref(b)} aria-hidden={k >= row.length || undefined} tabIndex={k >= row.length ? -1 : undefined}>
                    <div className="ti">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cScene(b)} alt={b.name} loading="lazy" />
                    </div>
                    <div className="tm">
                      <span>{CP(b)?.name ?? b.name}</span>
                      <V2Price product={CP(b)} />
                    </div>
                  </SapilLink>
                ))}
              </div>
            ))
          : [BEST_SELLERS.slice(0, BEST_SELLERS.length / 2), BEST_SELLERS.slice(BEST_SELLERS.length / 2)].map((row, r) => (
          <div key={r} className="mq" id={`mq${r + 1}`}>
            {[...row, ...row].map((i, k) => (
              <SapilLink key={`${i}-${k}`} className="tc" href={href(i)} aria-hidden={k >= row.length || undefined} tabIndex={k >= row.length ? -1 : undefined}>
                <div className="ti">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={campaign(i)} alt={name(i)} loading="lazy" />
                </div>
                <div className="tm">
                  <span>{name(i)}</span>
                  {priceH(i)}
                </div>
              </SapilLink>
            ))}
          </div>
        ))}
      </section>

      {cMore.length ? <HomeV2More more={cMore} sections={adminSections ?? []} /> : null}

      <section className="usp" id="usp">
        {[
          { icon: <><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="17.5" r="1.6" /><circle cx="17" cy="17.5" r="1.6" /></>, title: tk("uspDelivery"), text: freeDeliveryThreshold ? tk("uspDeliveryText", { threshold: freeDeliveryThreshold }) : null },
          { icon: <path d="M9 3h6M10 3v4l-4 9a3 3 0 0 0 3 4h6a3 3 0 0 0 3-4l-4-9V3" />, title: tk("uspSamples"), text: tk("uspSamplesText") },
          { icon: <><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>, title: tk("uspPayments"), text: cardsLine || tk("uspPaymentsFallback") },
          { icon: <path d="M4 13a8 8 0 0 1 16 0v3a2 2 0 0 1-2 2h-1v-6h3M4 13v3a2 2 0 0 0 2 2h1v-6H4" />, title: tk("uspService"), text: tk("uspServiceText") },
        ].map((u) => (
          <div key={u.title} className="rv">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">{u.icon}</svg>
            <h3>{u.title}</h3>
            {u.text ? <p>{u.text}</p> : null}
          </div>
        ))}
      </section>

      <section className="band news">
        <h2 className="ttl rv">{tk("newsTitle")}</h2>
        <div className="sub rv">{tk("newsSub")}</div>
        <form id="nf" onSubmit={newsletter.onSubmit} noValidate>
          <input
            type="email"
            required
            placeholder={tk("newsPlaceholder")}
            aria-label={tk("newsLabel")}
            value={newsletter.email}
            onChange={(e) => newsletter.setEmail(e.target.value)}
          />
          <button type="submit" disabled={newsletter.busy}>{tk("newsSubmit")}</button>
        </form>
        <div className="ok" id="nok" role="status">
          {newsletter.outcome ? tk("newsThanks") : newsletter.failure || newsletter.invalid ? tk("newsError") : null}
        </div>
      </section>

      {footSlot ? createPortal(<div className="sv2">{footer}</div>, footSlot) : null}
    </div>
  );
}

/** A world's "N fragrances, from …" line, at this shopper's prices. */
function WorldFrom({ products, text }: { products: Array<V2Product | null>; text: (price: string) => string }) {
  const from = useV2FromPrice(products);
  return <p>{from ? text(from) : null}</p>;
}
