import type { ProgressMark, ProgressRailLine, PromotionProgressRail } from "../types/promotions";

/**
 * What the compact promotion rail shows (bag drawer, bag page, checkout
 * summary), decided once for every brand; each brand draws it:
 * - `saved`: every step is done ("You saved 20%"): a single banner.
 * - `rail`: the headline, then reward steps (marks with a reward), plain steps
 *   (marks), or a meter; and one extra note (an unlocked offer).
 * Free gifts have their own line, so the GWP unlock sentence is left out.
 */
export type CompactProgressView =
  | { kind: "none" }
  | { kind: "saved"; headline: string }
  | {
      kind: "rail";
      headline: string | null;
      /** The marks carry rewards: draw them as a reward range (gift, %, delivery …). */
      rewardMarks: boolean;
      marks: ProgressMark[];
      /** 0–100 when there are no marks and the primary offer has a meter. */
      meter: number | null;
      note: string | null;
      /**
       * An offer that waits for more pieces ("Add 1 more item to get 1 free"), when the main goal is
       * another offer: drawn as its own goal with its offer's name. As a plain note under a bundle's
       * steps it read as that bundle's (owner 2026-12-23, Buy 3 pay for 2 under "Save 20% on the bundle").
       */
      quantityGoal: ProgressRailLine | null;
      /**
       * QA-128 (owner: "I got a free gift but the UI or wording didn't reflect it"): a free gift was
       * added. The rail names it ("Free gift unlocked: …") from the gift's catalogue name.
       */
      giftUnlocked: boolean;
    };

/**
 * The offer the bag shows as its main goal. A free gift offer whose gift waits to be chosen has met its
 * goal, and the bag's own gift line asks for the choice, so it is not a goal any more: shown, the same
 * gift was asked for twice (owner 2026-12-19, SA and Sapil bags).
 */
export function goalPrimary(
  progress: PromotionProgressRail | null | undefined,
  options: { giftToChoose?: boolean } = {},
): PromotionProgressRail["primary"] | null {
  const primary = progress?.primary ?? null;
  return primary && options.giftToChoose && primary.mechanic === "GWP" ? null : primary;
}

export function compactProgressView(
  rail: PromotionProgressRail | null | undefined,
  options: { giftToChoose?: boolean } = {},
): CompactProgressView {
  if (!rail) return { kind: "none" };
  const progress = { ...rail, primary: goalPrimary(rail, options) };
  if (
    !progress.primary &&
    !progress.unlockedSummary &&
    !progress.unlocked.length &&
    !progress.secondary.length &&
    !progress.marks.length
  ) {
    return { kind: "none" };
  }
  const giftUnlocked = progress.unlocked.some((line) => line.mechanic === "GWP");
  // Contract C3/C8: an item-count step left in the secondary lines ("Add 1 more item to get 20%
  // off", the next quantity tier) is the shopper's next action, so it is the note when the primary
  // line is something else, and it keeps a "saved" banner from hiding it.
  const quantityLine =
    progress.primary?.mechanic === "QUANTITY" ? null : (progress.secondary.find((line) => line.mechanic === "QUANTITY") ?? null);
  const quantityNudge = quantityLine?.message ?? null;
  const note = progress.unlockedSummary || progress.unlocked.find((line) => line.mechanic !== "GWP")?.message || null;
  const headline = progress.primary?.message ?? note ?? quantityNudge;
  if (!headline && !progress.marks.length && !giftUnlocked) return { kind: "none" };
  const stillOpen = progress.marks.some((mark) => mark.state !== "complete") || quantityNudge != null;
  const saved = headline != null && /saved\s+\d+\s*%|وفرت\s+\d+/i.test(headline) && !/add\s+\d|أضف/i.test(headline) && !stillOpen;
  if (saved && headline && !giftUnlocked) return { kind: "saved", headline };
  // "Choose a delivery method" has no amount to measure.
  const methodGap = /delivery method|طريقة توصيل/i.test(progress.primary?.message ?? "");
  const meter =
    !progress.marks.length && progress.primary && progress.primaryProgress != null && !methodGap ? progress.primaryProgress : null;
  return {
    kind: "rail",
    headline: progress.primary?.message ?? null,
    rewardMarks: progress.marks.some((mark) => Boolean(mark.rewardType)),
    marks: progress.marks,
    meter,
    note,
    quantityGoal: quantityLine,
    giftUnlocked,
  };
}

/**
 * Where a rail's track starts and ends, in percent of the row: each step is an equal column with
 * its circle centred, so the track runs from the first circle's centre to the last one's and never
 * past them (one shared rule for both brands, review R-L31/R-L32).
 */
export function railTrack(count: number): { edge: number; span: number } {
  const steps = Math.max(1, count);
  const edge = 50 / steps;
  return { edge, span: 100 - 2 * edge };
}

/**
 * How far along the track (0–100) the shopper is: step i sits at i / (steps − 1) of the track, the
 * last step at its end, and the fill moves between them in step with the amount spent towards the
 * next one. Before the first step it is 0 (the first circle is marked current).
 */
export function rewardFill(marks: ProgressMark[]): number {
  const thresholds = marks.map((mark) => Number(mark.threshold));
  const count = marks.length;
  if (count < 2 || thresholds.some((value) => !Number.isFinite(value) || value <= 0)) return 0;
  const at = (index: number) => (index / (count - 1)) * 100;
  const next = marks.find((mark) => mark.state === "current" && mark.threshold != null && mark.amountRemaining != null);
  let current = 0;
  if (next) {
    current = Math.max(0, Number(next.threshold) - Number(next.amountRemaining));
  } else if (marks.every((mark) => mark.state === "complete")) {
    return 100;
  } else {
    const done = [...marks].reverse().find((mark) => mark.state === "complete");
    current = Number(done?.threshold) || 0;
  }
  if (!Number.isFinite(current) || current <= thresholds[0]) return 0;
  if (current >= thresholds[count - 1]) return 100;
  for (let index = 1; index < count; index += 1) {
    if (current <= thresholds[index]) {
      const span = thresholds[index] - thresholds[index - 1];
      const ratio = span <= 0 ? 1 : (current - thresholds[index - 1]) / span;
      return at(index - 1) + (at(index) - at(index - 1)) * ratio;
    }
  }
  return 100;
}
