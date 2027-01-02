"use client";

/**
 * The v2 landing page's sections after its own (owner 2027-01-02: "add all five" that v1 has): shoppable videos,
 * reviews, the brand story and subscription plans, drawn in the v2 look, each only when the market's homepage in the
 * admin has that section, in the admin's order. Shop by notes is the design's own section above. The data and the
 * rules are v1's: the same merchandising videos, the reviews the admin picked, the story's words and photo, and the
 * market's live subscription plans (prices from the plan, never the editor).
 *
 * They are scenes like the design's own (owner 2027-01-02: "a completely different vibe" from the top of the page):
 * full screen, scroll-driven, a colour field from Sapil's bottles, a giant word behind. The videos and the reviews pin
 * and step one film or review per notch (data-steps, read by the page's scroll stops); the story's words light up as
 * it scrolls by, as the design's "Our story"; the plans rise in a dark room. They keep their own ScrollTriggers (these
 * sections arrive after the page's scene is set up) and refresh the page's positions when they appear.
 */
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MediaImage } from "@/components/ui/MediaImage";
import { toLandingPlanCards, type CmsPlanSelection } from "@/features/cms/components/sections/CmsSubscriptionPlans";
import type { LandingPlanCard } from "@/features/home/components/landing/LandingPlans";
import type { CmsSection } from "@/features/cms/types/cmsHome.types";
import { buildLinkContextFromSections } from "@/features/cms/utils/buildLinkContext";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { useShopableVideo } from "@/features/merchandising";
import { shopableDisplayInput } from "@/features/merchandising/utils/playableShopableSlides";
import { listSubscriptionPlans } from "@/features/subscriptions/api/subscription.api";
import { subscriptionKeys } from "@/features/subscriptions/api/subscription.keys";
import { useSubscriptionSettings } from "@/features/subscriptions/hooks/useSubscriptionContext";
import { useApiQuery } from "@/lib/api/queryHooks";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { ContentText } from "@/lib/i18n/ContentLanguage";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { parseBrandStory } from "../../components/home/cmsSections";
import { SapilLink } from "../../components/shared/SapilLink";
import { SapilShopperPrice } from "../../components/shared/SapilShopperPrice";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { bottleTones, DESIGN_SEEDED_COLOURS } from "../shared/bottleTones";
import { cmsReviews, type CmsMore } from "./cmsLanding";

export type Tk = (key: string, values?: Record<string, string | number>) => string;

export function useTk(): Tk {
  const t = useSapilCopy();
  return (key, values) => t(`homeV2.${key}` as SapilCopyKey, values);
}

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/** The section's own title from the admin (its title parts or heading), else the v2 wording. */
function titleOf(data: Record<string, unknown>, fallback: string): string {
  const parts = Array.isArray(data.title) ? data.title.map((p) => text((p as { text?: unknown })?.text)).join("") : "";
  return parts.trim() || text(data.heading) || fallback;
}

const still = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 860px)").matches;
const touch = () => typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

/** Sapil's bottle colours, as the scenes' colour fields: dark rooms for films, light washes for words. */
const TONES = Object.values(DESIGN_SEEDED_COLOURS)
  .map((hex) => bottleTones(hex))
  .filter((t): t is NonNullable<typeof t> => t !== null);

/**
 * After a scene is added or removed: every ScrollTrigger in page order, then positions again. These scenes can be set
 * up after the page's own and in any order (the films load last), and a pin set up out of order would throw off the
 * positions of the scenes below it.
 */
function settle() {
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

/**
 * These scenes' refresh order: after every scene of the page above them (priority 0), and among themselves in the
 * admin's order (a lower priority is refreshed later), so each position is worked out with the pins above it in place.
 */
const priorityOf = (order: number) => -1 - order;

/** A pinned scene of `steps` steps; returns the step on screen. Pins with the page's own scroll (Lenis + ScrollTrigger). */
function useSteppedPin(ref: RefObject<HTMLElement | null>, steps: number, perStep: number, order: number): number {
  const [k, setK] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || steps < 1) return;
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: `+=${steps * (phone() ? 100 : perStep)}%`,
      pin: true,
      refreshPriority: priorityOf(order),
      snap: touch() ? { snapTo: [0, ...Array.from({ length: steps }, (_, j) => (j + 0.5) / steps), 1], duration: { min: 0.2, max: 0.5 }, delay: 0.05 } : undefined,
      onUpdate: (s) => setK(Math.min(steps - 1, Math.floor(s.progress * steps))),
    });
    settle();
    return () => {
      st.kill(true);
      settle();
    };
  }, [ref, steps, perStep, order]);
  return k;
}

/** Plays the on-screen film (muted) and pauses the rest. */
function useFilm(box: RefObject<HTMLElement | null>, k: number, count: number) {
  useEffect(() => {
    box.current?.querySelectorAll("video").forEach((v, i) => {
      if (i === k && !still()) void v.play().catch(() => {});
      else v.pause();
    });
  }, [box, k, count]);
}

/**
 * Shoppable videos, as the new launches: the section pins and each notch brings the next film to the middle, tall in
 * its own 9:16 shape, the ones either side smaller and dimmed; the room takes the colour of a Sapil bottle and the
 * product's name stands huge behind; its price and Shop sit below.
 */
function V2Reels({ data, tk, order }: { data: Record<string, unknown>; tk: Tk; order: number }) {
  const { slides } = useShopableVideo();
  const reels = useMemo(() => slides.filter((s) => s.video?.url), [slides]);
  const ref = useRef<HTMLElement>(null);
  const k = useSteppedPin(ref, reels.length, 60, order);
  useFilm(ref, k, reels.length);
  // Nothing until the films are in: an empty scene never shows (and the page does not jump when they load).
  if (!reels.length) return null;
  const tone = TONES[k % TONES.length];
  const cur = reels[Math.min(k, reels.length - 1)];
  return (
    <section ref={ref} className="xScene xReelsScene" id="reels" data-name={tk("reelsName")} data-hint={tk("reelsHint")} data-steps={reels.length} style={{ "--room": tone.room, "--glow": tone.accent } as CSSProperties}>
      <div className="xRoom" />
      <div className="xHead">
        <h2 className="ttl">{titleOf(data, tk("reelsTitle"))}</h2>
        <div className="sub">{text(data.subtitle) || tk("reelsSub")}</div>
      </div>
      <div className="xWord" aria-hidden="true" key={cur.productId}>
        {cur.name.split("").map((ch, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.03}s` }}>
            {ch === " " ? "\u00a0" : ch}
          </span>
        ))}
      </div>
      <div className="xStage">
        {reels.map((slide, i) => {
          const off = i - k;
          return (
            <div key={slide.productId} className="xFilm" data-off={Math.max(-2, Math.min(2, off))} aria-hidden={off !== 0 || undefined}>
              <video
                muted
                loop
                playsInline
                preload={Math.abs(off) < 2 ? "metadata" : "none"}
                poster={resolveCatalogImageUrl(slide.image) ?? undefined}
                src={slide.video?.url ?? undefined}
                aria-label={tk("reelVideo", { name: slide.name })}
              />
            </div>
          );
        })}
      </div>
      <div className="cnt">
        {pad2(k + 1)} / {pad2(reels.length)}
      </div>
      <div className="xBand">
        <div className="xBandName">
          <ContentText>{cur.name}</ContentText>
          <SapilShopperPrice product={shopableDisplayInput(cur)} prefix=" · " className="xSoft" wasClassName="xWas" />
        </div>
        {cur.slug ? (
          <SapilLink className="btn xLight" href={`/products/${cur.slug}`}>
            {tk("reelsShop")}
          </SapilLink>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Reviews, as the design's words: the section pins, a notch per review; each comes up word by word, large and light,
 * on a wash of a Sapil bottle's colour, with the stars, the shopper and the bottle under it.
 */
function V2Reviews({ data, tk, order }: { data: Record<string, unknown>; tk: Tk; order: number }) {
  const { heading, reviews } = cmsReviews(data);
  const ref = useRef<HTMLElement>(null);
  const k = useSteppedPin(ref, reviews.length, 55, order);
  if (!reviews.length) return null;
  const r = reviews[Math.min(k, reviews.length - 1)];
  const tone = TONES[(k + 3) % TONES.length];
  return (
    <section ref={ref} className="xScene xRevScene" id="reviews" data-name={tk("reviewsName")} data-hint="" data-steps={reviews.length} style={{ "--wash": tone.pastel, "--deep": tone.deep } as CSSProperties}>
      <div className="xWash" />
      <div className="xHead">
        <h2 className="ttl">{heading || tk("reviewsTitle")}</h2>
      </div>
      <figure className="xSay" key={r.id}>
        {r.rating ? (
          <div className="xStars" role="img" aria-label={tk("reviewStars", { n: r.rating })}>
            {"★".repeat(Math.round(r.rating))}
            <span className="xFade">{"★".repeat(5 - Math.round(r.rating))}</span>
          </div>
        ) : null}
        <blockquote>
          {r.body.split(/\s+/).map((w, i) => (
            <Fragment key={i}>
              <span style={{ animationDelay: `${0.15 + i * 0.045}s` }}>{w}</span>{" "}
            </Fragment>
          ))}
        </blockquote>
        <figcaption>
          <span>
            {r.name}
            {r.verified ? <span className="xFade"> · {tk("reviewVerified")}</span> : null}
          </span>
          {r.product ? (
            r.slug ? (
              <SapilLink className="xUnder" href={`/products/${r.slug}`}>
                <ContentText>{r.product}</ContentText>
              </SapilLink>
            ) : (
              <span className="xFade">
                <ContentText>{r.product}</ContentText>
              </span>
            )
          ) : null}
        </figcaption>
      </figure>
      {reviews.length > 1 ? (
        <div className="xBand xBandDark">
          <div className="cnt">
            {pad2(k + 1)} / {pad2(reviews.length)}
          </div>
        </div>
      ) : null}
    </section>
  );
}

/**
 * Our story, as the design's "Our story": the heading's words light up one by one as the section scrolls by, over the
 * story's photo when it has one (a full-screen picture that settles from a slow zoom), then the words and the link.
 */
function V2About({ data, sections, tk, order }: { data: Record<string, unknown>; sections: readonly CmsSection[]; tk: Tk; order: number }) {
  const story = parseBrandStory(data, buildLinkContextFromSections([...sections]));
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const words = el.querySelectorAll(".xLit span");
      if (still()) gsap.set(words, { opacity: 1 });
      else gsap.fromTo(words, { opacity: 0.12 }, { opacity: 1, stagger: 0.08, ease: "none", scrollTrigger: { trigger: el, start: "top 70%", end: "center 45%", scrub: 0.6, refreshPriority: priorityOf(order) } });
      const pic = el.querySelector(".xPic");
      if (pic && !still()) gsap.fromTo(pic, { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 1, refreshPriority: priorityOf(order) } });
    }, el);
    settle();
    return () => {
      ctx.revert();
      settle();
    };
  }, [story?.heading, order]);
  if (!story) return null;
  return (
    <section ref={ref} className={story.image ? "xScene xStoryScene onPic" : "xScene xStoryScene"} id="about" data-name={tk("aboutName")} data-hint="">
      {story.image ? (
        <div className="xPicBox">
          <div className="xPic">
            <MediaImage src={story.image} alt={story.alt} fill sizes="100vw" className="object-cover" />
          </div>
        </div>
      ) : null}
      <div className="xStoryIn">
        <div className="lab">{story.eyebrow || tk("aboutName")}</div>
        <h2 className="xLit">
          {story.heading.split(/\s+/).map((w, i) => (
            <Fragment key={i}>
              <span>{w}</span>{" "}
            </Fragment>
          ))}
        </h2>
        <div className="xStoryTxt">
          {story.paragraphs.map((p, i) => (
            <p key={i}>
              <ContentText>{p}</ContentText>
            </p>
          ))}
          {story.cta ? (
            <SapilLink className={story.image ? "btn xLight" : "btn"} href={story.cta.href}>
              <ContentText>{story.cta.label}</ContentText>
            </SapilLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** Subscription plans: the market's live plans (shown only where the market sells subscriptions). */
function V2Plans({ data, tk, order }: { data: Record<string, unknown>; tk: Tk; order: number }) {
  const t = useShopCopy();
  const settings = useSubscriptionSettings();
  const open = settings.status === "ready" && settings.settings.enabled;
  const zoneCode = settings.status === "ready" ? settings.market.zoneCode : "";
  const plans = useApiQuery(subscriptionKeys.plans(zoneCode), () => listSubscriptionPlans(zoneCode), { enabled: open });
  if (!open || !plans.isSuccess) return null;
  const picks = Array.isArray(data.plans) ? (data.plans as Parameters<typeof toLandingPlanCards>[2]) : [];
  const selection: CmsPlanSelection = data.planSelection === "CHOSEN" ? "CHOSEN" : "ALL_LIVE";
  const cards = toLandingPlanCards(plans.data, t, picks, selection);
  if (!cards.length) return null;
  return <V2PlansView data={data} cards={cards} tk={tk} order={order} />;
}

/**
 * The plans in a dark room, as the Society's closing screen: a giant word behind, the plans rising into place as the
 * room comes into view, the featured one lit; names, prices and what comes in the box from the plan.
 */
export function V2PlansView({ data, cards, tk, order = 9 }: { data: Record<string, unknown>; cards: LandingPlanCard[]; tk: Tk; order?: number }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const items = el.querySelectorAll(".xPlanCard");
      if (still()) return;
      gsap.fromTo(items, { y: 120, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: el, start: "top 65%", refreshPriority: priorityOf(order) } });
      gsap.fromTo(el.querySelector(".xBig"), { yPercent: 20 }, { yPercent: -20, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 1, refreshPriority: priorityOf(order) } });
    }, el);
    settle();
    return () => {
      ctx.revert();
      settle();
    };
  }, [cards.length, order]);
  return (
    <section ref={ref} className="xScene xPlanScene" id="plans" data-name={tk("plansName")} data-hint="">
      <div className="xBig" aria-hidden="true">
        {tk("plansWord")}
      </div>
      <div className="xHead">
        <h2 className="ttl">{text(data.heading) || tk("plansTitle")}</h2>
        <div className="sub">{text(data.description) || tk("plansSub")}</div>
      </div>
      <div className="xPlanRow" style={{ "--n": cards.length } as CSSProperties}>
        {cards.map((c) => (
          <article key={c.id} className={c.featured ? "xPlanCard on" : "xPlanCard"}>
            {c.badgeLabel ? <span className="xTag">{c.badgeLabel}</span> : null}
            <h3>
              <ContentText>{c.name}</ContentText>
            </h3>
            <div className="xPrice">
              {c.displayPrice}
              {c.billingIntervalLabel ? <span> {c.billingIntervalLabel}</span> : null}
            </div>
            {c.description ? (
              <p>
                <ContentText>{c.description}</ContentText>
              </p>
            ) : null}
            {c.benefits?.length ? (
              <ul>
                {c.benefits.map((b, i) => (
                  <li key={i}>
                    <ContentText>{b}</ContentText>
                  </li>
                ))}
              </ul>
            ) : null}
            {c.href ? (
              <SapilLink className={c.featured ? "btn" : "btn xLight"} href={c.href}>
                {c.ctaLabel}
              </SapilLink>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** The sections in the admin's order; a kind the brand or market does not offer draws nothing. */
export function HomeV2More({ more, sections }: { more: readonly CmsMore[]; sections: readonly CmsSection[] }) {
  const tk = useTk();
  return (
    <>
      {more.map((m, order) => {
        if (m.kind === "reels") return <V2Reels key={m.id} data={m.data} tk={tk} order={order} />;
        if (m.kind === "reviews") return <V2Reviews key={m.id} data={m.data} tk={tk} order={order} />;
        if (m.kind === "about") return <V2About key={m.id} data={m.data} sections={sections} tk={tk} order={order} />;
        if (m.kind === "plans" && brandFeatureEnabled("subscriptions")) return <V2Plans key={m.id} data={m.data} tk={tk} order={order} />;
        return null;
      })}
    </>
  );
}
