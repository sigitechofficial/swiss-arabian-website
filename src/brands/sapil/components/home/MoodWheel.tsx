"use client";

import { ContentText, useContentLang } from "@/lib/i18n/ContentLanguage";
import { canBuyNow } from "@/features/catalog/utils/productPrice";
import { displayPriceTotal } from "@/features/catalog/utils/displayPrice";
import { useProductDisplayPrices } from "@/features/promotions/hooks/useProductDisplayPrice";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, Chip, Wrap, cx } from "../../ui";
import { useSapilPrice } from "../shared/useSapilPrice";
import type { Mood } from "./cmsSections";
import { SapilProductCard, SapilProductRow } from "../product";
import { useAddBundle } from "./HomeBundles";

const C = 200;
const R = 200;
/**
 * 3 decimals: Math.sin / Math.cos may differ in the last digits between the server (Node) and the
 * browser, and an SVG attribute built from them would not hydrate (26.794919243112332 vs …304).
 */
export const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** Point on the wheel at angle `a` (degrees, clockwise from 12 o’clock), radius `r`, rounded. */
export const pt = (a: number, r: number): [number, number] => [
  round3(C + r * Math.sin((a * Math.PI) / 180)),
  round3(C - r * Math.cos((a * Math.PI) / 180)),
];

/** Rotation that brings mood `i` under the pointer from `rot`, after `turns` full turns. */
export function spinTarget(rot: number, i: number, count: number, turns: number): number {
  const seg = 360 / count;
  const target = -(i * seg + seg / 2);
  const delta = (((target - rot) % 360) + 360) % 360;
  return rot + turns * 360 + delta;
}

/** A random mood other than the current one (v9 "Spin"). */
function randomOther(current: number, count: number): number {
  if (count < 2) return current;
  const step = 1 + Math.floor(Math.random() * (count - 1));
  return (current + step) % count;
}

/** Phones (v9 ≤749px): the result is under the wheel, out of view after a spin. */
function isPhone() {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 749px)").matches;
}

function reduced() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * v9 "Shop by mood": a wheel of CMS moods (MOOD_PICKER). Spin for a random mood or
 * pick one from the wheel / legend; the result shows its products and "add all".
 */
export function MoodWheel({ eyebrow: _eyebrow, heading, spinLabel, moods }: { eyebrow: string | null; heading: string | null; spinLabel: string | null; moods: Mood[] }) {
  const content = useContentLang();
  const t = useSapilCopy();
  const price = useSapilPrice();
  const seg = 360 / moods.length;
  const [rot, setRot] = useState(-(seg / 2));
  const [current, setCurrent] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [duration, setDuration] = useState(0);
  const [tick, setTick] = useState(0);
  const timer = useRef<number | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const { added, add } = useAddBundle();
  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const spinTo = (i: number, turns: number, dur: number) => {
    if (spinning) return;
    const reduce = reduced();
    setSpinning(true);
    setDuration(reduce ? 0.01 : dur);
    setRot((r) => spinTarget(r, i, moods.length, turns));
    timer.current = window.setTimeout(
      () => {
        setSpinning(false);
        setTick((n) => n + 1);
        setCurrent(i);
        // On phones, bring the chosen mood and its products into view.
        if (isPhone()) {
          window.requestAnimationFrame(() =>
            result.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }),
          );
        }
      },
      reduce ? 30 : dur * 1000 + 60,
    );
  };
  const pick = (i: number) => {
    if (i !== current) spinTo(i, 1, 1.2);
  };
  const spin = () => spinTo(randomOther(current, moods.length), 5, 3.4);

  const mood = moods[current];
  // What "Add all" adds: what can be bought now, by the shared rule (D85).
  const sellable = mood.products.filter(({ product: p }) => canBuyNow(p));
  // "Add all" names what the cards show: each bottle's price for this shopper (the one rule, D56).
  const sum = displayPriceTotal(useProductDisplayPrices(sellable.map(({ product }) => product)));

  return (
    <section
      id="mood"
      aria-label={heading ?? t("home.moodLabel")}
      // Brand beige (guidelines 2026-12-30); the moods differ by their slices and bottles, not by colour.
      style={{ "--sapil-mood": "var(--sapil-beige)" } as CSSProperties}
      // Its own room above and below (owner 2026-12-30): a smaller wheel inside more padding.
      className={`py-[44px] short:py-[28px] max-900:py-[32px] bg-sapil-mood [transition:background_.7s_var(--sapil-ease)] overflow-hidden scroll-mt-[88px]`}
    >
      <Wrap>
        {/* Phones: the section's own title, as every section has, so the wheel does not read as part of
            the notes above it (owner 2026-12-30). Wider screens show the wheel beside the mood's name. */}
        <p
          aria-hidden="true"
          className="hidden max-900:block text-[16px] font-[500] !leading-[1.15] !tracking-[.02em] text-sapil-ink mb-[24px]"
        >
          {heading ? <ContentText>{heading}</ContentText> : t("home.moodLabel")}
        </p>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[56px] items-center max-900:grid-cols-1 max-900:gap-[32px]">
          <div className="relative w-[min(400px,100%,calc(var(--sapil-fit-h)-170px))] aspect-square justify-self-center">
            <svg
              key={tick}
              aria-hidden="true"
              viewBox="0 0 30 40"
              className={cx(
                "absolute left-1/2 top-[-14px] w-[30px] h-[40px] [transform:translateX(-50%)] z-[3] [filter:drop-shadow(0_4px_6px_rgba(30,20,10,.25))] origin-[50%_25%]",
                tick > 0 && "animate-sapil-tick",
              )}
            >
              <path d="M15 38 2.5 14a12.5 12.5 0 1 1 25 0Z" fill="var(--sapil-accent)" />
              <circle cx="15" cy="13" r="4.5" fill="var(--sapil-card)" />
            </svg>
            <div
              className="w-full h-full rounded-full shadow-sapil-lg bg-sapil-card"
              style={{
                transform: `rotate(${rot}deg)`,
                transition: `transform ${duration}s cubic-bezier(.12,.72,.12,1)`,
              }}
            >
              <svg viewBox="0 0 400 400" className="w-full h-full block rounded-full" role="group" aria-label={t("home.moodWheel")}>
                {moods.map((m, i) => {
                  const a0 = i * seg;
                  const a1 = a0 + seg;
                  const mid = a0 + seg / 2;
                  const [x0, y0] = pt(a0, R);
                  const [x1, y1] = pt(a1, R);
                  const [tx, ty] = pt(mid, 150);
                  const [ix, iy] = pt(mid, 104);
                  const flip = mid > 90 && mid < 270 ? mid + 180 : mid;
                  const img = resolveCatalogImageUrl(m.products[0]?.product.imageUrl);
                  return (
                    <g key={m.id} className="cursor-pointer group/seg" onClick={() => pick(i)} aria-hidden="true">
                      <path
                        d={`M${C},${C} L${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} Z`}
                        style={{ fill: i % 2 ? "var(--sapil-beige)" : "var(--sapil-white)" }}
                        stroke="var(--sapil-card)"
                        strokeWidth="3"
                        className="[transition:filter_.2s] group-hover/seg:brightness-[.97]"
                      />
                      {img ? <image href={img} x={round3(ix - 24)} y={round3(iy - 24)} width="48" height="48" transform={`rotate(${mid} ${ix} ${iy})`} /> : null}
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${flip} ${tx} ${ty})`}
                        className="font-sapil-sans text-[12px] font-[500] tracking-[.06em] uppercase fill-sapil-ink pointer-events-none"
                        // SVG text takes no HTML span: its own language and direction attributes (B18-1).
                        {...("lang" in content ? { lang: content.lang, direction: content.dir } : {})}
                      >
                        {m.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <button
              type="button"
              onClick={spin}
              disabled={spinning}
              aria-label={spinLabel ?? `${t("home.moodSpinSmall")} ${t("home.moodSpinBig")}`}
              className="absolute left-1/2 top-1/2 w-[30%] aspect-square [transform:translate(-50%,-50%)] rounded-full bg-sapil-white text-sapil-accent z-[2] grid place-content-center gap-[2px] shadow-[0_0_0_8px_var(--sapil-card),var(--sapil-sh-lg)] [transition:transform_.2s_var(--sapil-ease)] hover:[transform:translate(-50%,-50%)_scale(1.05)] active:[transform:translate(-50%,-50%)_scale(.96)] disabled:cursor-wait"
            >
              <small className="text-[11px] tracking-[.14em] uppercase text-sapil-muted">{t("home.moodSpinSmall")}</small>
              <b className="font-sapil-serif font-[400] text-[18px] leading-[1]">{t("home.moodSpinBig")}</b>
            </button>
          </div>
          <div ref={result} className="scroll-mt-[72px]">
          <div key={current} aria-live="polite" className="max-900:text-center">
            <p role="heading" aria-level={2} className="sapil-h text-[18px] max-749:text-[16px] font-[500] !leading-[1.15] !tracking-[.02em] mb-[8px] animate-[sapil-rise_.55s_var(--sapil-ease)_both]"><ContentText>{mood.name}</ContentText></p>
            <p className="font-sapil-serif text-[20px] text-sapil-ink-2 mb-[28px] short:mb-[16px] animate-[sapil-rise_.55s_var(--sapil-ease)_both]">
              <ContentText>{mood.line}</ContentText>
              {mood.notes.length ? ` ${t("home.moodNotes", { notes: mood.notes.join(", ").toLowerCase() })}` : null}
            </p>
            <div className="grid grid-cols-3 gap-[16px] mb-[28px] short:mb-[16px] [--sapil-card-img-max:max(140px,min(220px,calc(var(--sapil-fit-h)-380px)))] text-start max-900:grid-cols-none max-900:grid-flow-col max-900:auto-cols-[58%] max-900:overflow-x-auto max-900:snap-x max-900:snap-mandatory max-900:scroll-px-sapil-gut max-900:[scrollbar-width:none] max-900:-mx-sapil-gut max-900:mb-[24px] max-900:px-sapil-gut max-749:hidden">
              {mood.products.slice(0, 3).map(({ product }) => (
                <div key={product.id} className="max-900:snap-start [&_.sapil-h]:!text-[14px] [&_.tabular-nums]:!text-[14px]">
                  {/* white tiles: the cards sit on the mood's coloured band */}
                  <SapilProductCard product={product} tile="var(--sapil-card)" quickView={false} imageSizes="(max-width: 900px) 58vw, 16vw" />
                </div>
              ))}
            </div>
            {/* Phones: all three at once, as compact rows with a filled "Add" button. */}
            <ul className="hidden max-749:flex flex-col gap-[10px] mb-[24px]">
              {mood.products.slice(0, 3).map(({ product }) => (
                <li key={product.id} className="bg-sapil-card rounded-[16px] p-[10px] pe-[12px] shadow-sapil">
                  <SapilProductRow product={product} />
                </li>
              ))}
            </ul>
            {sellable.length > 1 && sum ? (
              <Button variant="bag" onClick={() => add(mood.id, sellable)}>
                {added === mood.id ? t("product.added") : t("home.moodAddAll", { count: sellable.length, price: price(sum.amount, sum.currency) })}
              </Button>
            ) : null}
          </div>
          </div>
        </div>
        <div role="group" aria-label={t("home.moodChoose")} className="flex flex-wrap gap-[8px] mt-[40px] short:mt-[20px] justify-center">
          {moods.map((m, i) => (
            <Chip
              key={m.id}
              dot={m.color}
              pressed={i === current}
              onClick={() => pick(i)}
              className={i === current ? undefined : "!bg-[rgba(255,253,250,.7)] !border-transparent"}
            >
              <ContentText>{m.name}</ContentText>
            </Chip>
          ))}
        </div>
      </Wrap>
    </section>
  );
}
