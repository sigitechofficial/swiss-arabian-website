"use client";

import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { firstOwnText } from "@/lib/i18n/messages";
import { useShopHasOwnText } from "@/lib/i18n/ShopLocaleProvider";
import { useFreeShippingBar } from "../hooks/useFreeShippingBar";
import { BagGoalFrame } from "./BagGoalFrame";
import { isFreeShippingOffer } from "../types/promotions";
import { offerQualificationMessage } from "../utils/qualificationCopy";
import { setBundleNotes } from "../utils/setBundlePresentation";
import {
  shipBarInline,
  shipCopy,
  shipCopyFree,
  shipFill,
  shipMore,
  shipMoreSummary,
  shipTrack,
  shipVariant,
} from "@/styles/cartChrome";

/** Notes shown before "Show N more notes". */
export const VISIBLE_NOTES = 2;

/**
 * Free delivery and what the shopper can still reach. Never why an offer was not used: shoppers do
 * not get a list of offers they did not receive (QA-82, the owner: "what shit presentation is
 * this"); the reasons stay in the quote for the team. A typed code is answered at its field.
 */
export function PromotionUnlockNote({
  surface = "cart",
  barOnly = false,
}: {
  surface?: string;
  /**
   * Only the free-delivery bar, without notes: the offer rail draws it above its goals (it never
   * hides it). The bar looks the same with or without goals (owner, 2026-12-17: with no offer in
   * progress it fell back to an older boxed bar); the parent owns the padding.
   */
  barOnly?: boolean;
}) {
  const {
    freeDelivery,
    showBar,
    unlocked,
    threshold,
    progressPercent,
    currency,
    snapshot,
    offers,
    basesDiffer,
    standardMethodCode,
  } = useFreeShippingBar();
  const t = useShopCopy();
  const hasOwn = useShopHasOwnText();
  // UAE-G1075: what the gap counts, only when offer goals count another total.
  const paidNote = basesDiffer ? t("promotions.basis.afterDiscounts") : null;
  const [whoop, setWhoop] = useState(false);
  const wasFreeRef = useRef<boolean | null>(null);

  // Each offer's note, kept with its offer so the bar can stand in for the free-delivery ones.
  const offerNotes = offers.flatMap((offer) => {
    const note = offerQualificationMessage(offer, currency, { shippingApplied: unlocked }, t);
    return note ? [{ note, freeShipping: isFreeShippingOffer(offer) }] : [];
  });
  const qualificationNotes = offerNotes.map((entry) => entry.note);
  // With the bar on screen, the bar speaks for free delivery: free-delivery offers (by the
  // server's discountType, in any language) add no second note.
  const extraNotes = showBar
    ? offerNotes.filter((entry) => !entry.freeShipping).map((entry) => entry.note)
    : qualificationNotes;

  const bundleNotes = setBundleNotes(offers, snapshot);

  useEffect(() => {
    const previouslyFree = wasFreeRef.current;
    wasFreeRef.current = unlocked;
    if (!unlocked || previouslyFree !== false) return;
    setWhoop(true);
    const id = window.setTimeout(() => setWhoop(false), 1100);
    return () => window.clearTimeout(id);
  }, [unlocked]);

  if (barOnly && (!showBar || progressPercent == null)) return null;
  if (
    !showBar &&
    !qualificationNotes.length &&
    !bundleNotes.length
  )
    return null;

  // What to do next, then bundle notes.
  const notes = [...new Set([...extraNotes, ...bundleNotes])];

  const variant = shipVariant(surface);

  // The delivery method's own threshold names the method ("free Express delivery"): another
  // method may still charge (UAE-G449). Not the market's standard method, the one the bag already
  // prices: "free shipping" says it (user, 2026-12-15: "don't need to say standard").
  const thresholdMethod = freeDelivery.source === "METHOD_THRESHOLD" ? freeDelivery.method : null;
  const method = thresholdMethod && thresholdMethod.code !== standardMethodCode ? thresholdMethod : null;
  // The sentence naming the method only where this language has it; otherwise the plain sentence,
  // whole, and the method's name on its own line (B13-6: "توصيل عادي Spend … more for free").
  const spendKey = method
    ? firstOwnText(hasOwn, ["promotions.qualify.spendFreeMethod", "promotions.qualify.spendFreeShipping"] as const)
    : "promotions.qualify.spendFreeShipping";
  const unlockedKey = method
    ? firstOwnText(hasOwn, ["promotions.qualify.freeMethodUnlocked", "promotions.qualify.freeShippingUnlocked"] as const)
    : "promotions.qualify.freeShippingUnlocked";
  const methodValues = { method: method?.name ?? "" };
  const barCopy = unlocked
    ? null
    : freeDelivery.state === "IN_PROGRESS"
      ? [t(spendKey, { amount: formatMoney(freeDelivery.remaining, currency), ...methodValues }), paidNote]
          .filter(Boolean)
          .join(" ")
      : (qualificationNotes[0] ?? null);
  const unlockedCopy = t(unlockedKey, methodValues);
  const thresholdText = threshold != null ? formatMoney(threshold, currency, { trimWholeAmounts: true }) : "";
  const shownKey = unlocked ? unlockedKey : freeDelivery.state === "IN_PROGRESS" ? spendKey : null;
  const methodNote =
    method && (shownKey === "promotions.qualify.spendFreeShipping" || shownKey === "promotions.qualify.freeShippingUnlocked")
      ? method.name
      : null;

  // One compact row (QA-76): one line + the threshold at the flag, then a thin track with a van
  // riding the fill's edge. Never offer notes here (QA-82).
  const bar = progressPercent == null ? null : (
    <>
      <div className="flex items-center gap-2">
        <p className={`${shipCopy[variant]} ${unlocked ? shipCopyFree : ""} m-0! min-w-0 flex-1 text-label! leading-[18px]! font-normal!`}>
          {unlocked ? unlockedCopy : barCopy}
          {methodNote ? (
            <span className="block text-caption text-[var(--ink-2)]" data-delivery-method="">
              {methodNote}
            </span>
          ) : null}
        </p>
        {threshold != null && !unlocked ? (
          // Where free delivery starts, at the end of the track. No glyph beside the amount: the small
          // finish flag read as a second currency sign ("₽ ⃃250", UAE-G1234). Named for screen readers.
          <span className="shrink-0 text-caption text-[var(--ink-2)] tabular-nums" data-ship-threshold="">
            <span className="sr-only">{t("promotions.qualify.freeShippingFrom", { amount: thresholdText })}</span>
            <span aria-hidden="true" dir="ltr">{thresholdText}</span>
          </span>
        ) : null}
      </div>
      <div
        className={`${shipTrack[variant]} relative mt-3 overflow-visible`}
        data-ship-track=""
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPercent}
      >
        <div
          className={`${shipFill[variant]} transition-[width] duration-700 ease-out motion-reduce:transition-none`}
          style={{ width: `${progressPercent}%` }}
        />
        <DeliveryVan percent={progressPercent} />
      </div>
    </>
  );

  return (
    <div
      className={shipBarInline}
      data-free={unlocked ? "" : undefined}
      data-whoop={whoop ? "" : undefined}
      aria-live="polite"
    >
      {showBar && bar ? (
        // In the offer rail it reads like the other goals: icon well and kind (owner 2026-12-13).
        <BagGoalFrame icon="delivery" label={t("promo.tag.delivery")}>{bar}</BagGoalFrame>
      ) : null}
      {barOnly || !notes.length ? null : (
        <div className={showBar ? "mt-3" : ""}>
          <NoteList notes={notes} className={shipCopy[variant]} t={t} />
        </div>
      )}
    </div>
  );
}

/**
 * At most VISIBLE_NOTES notes at once; the rest sit behind "Show 2 more notes" so a busy bag
 * stays readable.
 */
function NoteList({
  notes,
  className,
  t,
}: {
  notes: string[];
  className: string;
  t: ReturnType<typeof useShopCopy>;
}) {
  const shown = notes.slice(0, VISIBLE_NOTES);
  const more = notes.slice(VISIBLE_NOTES);
  return (
    <>
      {shown.map((note) => (
        <p className={className} key={note}>
          {note}
        </p>
      ))}
      {more.length ? (
        <details className={shipMore}>
          <summary className={`${className} ${shipMoreSummary}`}>
            {t("promotions.notes.more", { count: more.length })}
          </summary>
          {more.map((note) => (
            <p className={className} key={note}>
              {note}
            </p>
          ))}
        </details>
      ) : null}
    </>
  );
}

/**
 * A small van on the fill's leading edge: it drives to the new place when the bag changes (the
 * owner: "earlier we used to have a delivery van kind of thing which moved"). Mirrored and driving
 * the other way on right-to-left pages; no travel with reduced motion.
 */
function DeliveryVan({ percent }: { percent: number }) {
  const at = Math.max(0, Math.min(100, percent));
  // The van stands on the bar (wheels on its top edge) with its front at the fill's leading edge,
  // never past the bar's end or before its start: clamp(0, at% − van width, 100% − van width).
  // Mirrored on right-to-left pages, where the fill grows from the right.
  return (
    <span
      className="pointer-events-none absolute bottom-full mb-px transition-[inset-inline-start] duration-700 ease-out motion-reduce:transition-none"
      style={{ insetInlineStart: `clamp(0px, calc(${at}% - 19px), calc(100% - 19px))` }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 22 14" className="block h-3 w-[19px] text-[var(--ink)] rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M1.5 1.5h11v8h-11zM12.5 4.5h4l3.5 3.5v1.5h-7.5z" fill="var(--cream)" />
        <circle cx="5" cy="11.5" r="1.6" fill="var(--cream)" />
        <circle cx="16" cy="11.5" r="1.6" fill="var(--cream)" />
      </svg>
    </span>
  );
}
