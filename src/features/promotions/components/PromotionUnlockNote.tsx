"use client";

import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useFreeShippingBar } from "../hooks/useFreeShippingBar";
import { promotionConflictNotes } from "../utils/conflictNotes";
import { isFreeShippingOffer } from "../types/promotions";
import { offerQualificationMessage } from "../utils/qualificationCopy";
import { setBundleNotes } from "../utils/setBundlePresentation";
import {
  shipBarClass,
  shipCopy,
  shipCopyFree,
  shipFill,
  shipMore,
  shipMoreSummary,
  shipTrack,
  shipVariant,
  shipWhoopCheck,
} from "@/styles/cartChrome";

/** Notes shown before "Show N more notes". */
export const VISIBLE_NOTES = 2;

export function PromotionUnlockNote({
  surface = "cart",
  conflictsOnly = false,
}: {
  surface?: string;
  /**
   * Only "why an offer wasn't used" notes, under a compact rail that already shows the next step
   * and the delivery bar (gaps 23, 41, 80).
   */
  conflictsOnly?: boolean;
}) {
  const {
    freeDelivery,
    showBar,
    unlocked,
    progressPercent,
    currency,
    snapshot,
    offers,
  } = useFreeShippingBar();
  const t = useShopCopy();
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

  // Offers by code, so a conflict note names an automatic offer, not its internal code.
  const offerNames = new Map(
    offers.flatMap((offer) => {
      const name = offer.title?.trim() || offer.label?.trim();
      return name
        ? [offer.code, offer.campaignCode].flatMap((code) => (code?.trim() ? [[code.trim().toUpperCase(), name] as const] : []))
        : [];
    }),
  );
  const conflicts = promotionConflictNotes(snapshot?.rejected, t, currency, offerNames);
  const bundleNotes = setBundleNotes(offers, snapshot);

  useEffect(() => {
    const previouslyFree = wasFreeRef.current;
    wasFreeRef.current = unlocked;
    if (!unlocked || previouslyFree !== false) return;
    setWhoop(true);
    const id = window.setTimeout(() => setWhoop(false), 1100);
    return () => window.clearTimeout(id);
  }, [unlocked]);

  if (conflictsOnly) {
    if (!conflicts.length) return null;
    return (
      <div className="mt-2" aria-live="polite">
        <NoteList notes={conflicts} className={shipCopy[shipVariant(surface)]} t={t} />
      </div>
    );
  }

  if (
    !showBar &&
    !qualificationNotes.length &&
    !conflicts.length &&
    !bundleNotes.length
  )
    return null;

  // Order: what to do next, then why an offer wasn't used, then bundle notes.
  const notes = [...new Set([...extraNotes, ...conflicts, ...bundleNotes])];

  const variant = shipVariant(surface);
  const classes = shipBarClass(variant);

  // The delivery method's own threshold names the method ("free Standard delivery"): another
  // method may still charge (UAE-G449).
  const method = freeDelivery.source === "METHOD_THRESHOLD" ? freeDelivery.method : null;
  const barCopy = unlocked
    ? null
    : freeDelivery.state === "IN_PROGRESS"
      ? method
        ? t("promotions.qualify.spendFreeMethod", { amount: formatMoney(freeDelivery.remaining, currency), method: method.name })
        : t("promotions.qualify.spendFreeShipping", { amount: formatMoney(freeDelivery.remaining, currency) })
      : (qualificationNotes[0] ?? null);
  const unlockedCopy = method
    ? t("promotions.qualify.freeMethodUnlocked", { method: method.name })
    : t("promotions.qualify.freeShippingUnlocked");

  return (
    <div
      className={classes}
      data-free={unlocked ? "" : undefined}
      data-whoop={whoop ? "" : undefined}
      aria-live="polite"
    >
      {showBar && progressPercent != null ? (
        <>
          <p
            className={
              unlocked
                ? `${shipCopy[variant]} ${shipCopyFree[variant]}`
                : shipCopy[variant]
            }
          >
            {unlocked ? (
              <>
                <span className={shipWhoopCheck} aria-hidden="true" />
                {unlockedCopy}
              </>
            ) : (
              barCopy
            )}
          </p>
          <div
            className={shipTrack[variant]}
            data-ship-track=""
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
          >
            <div
              className={shipFill[variant]}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </>
      ) : null}
      <NoteList notes={notes} className={shipCopy[variant]} t={t} />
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
