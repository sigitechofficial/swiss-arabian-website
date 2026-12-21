"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { ProgressRailLine } from "../types/promotions";
import { useApplicablePromotions } from "./useApplicablePromotions";

/**
 * UAE-G1075: offer goals count the goods after product discounts; free delivery counts what the
 * shopper pays. With a code or an order discount in the bag the two gaps differ, and each line
 * says what it counts. Only then: with nothing to tell apart, the lines read as before. Every
 * brand's bag uses these.
 */
export function useGoalBasisLabels(): { paid: string | null; goal: string | null } {
  const { data } = useApplicablePromotions();
  const t = useShopCopy();
  if (!data?.basesDiffer) return { paid: null, goal: null };
  return { paid: t("promotions.basis.afterDiscounts"), goal: t("promotions.basis.goal") };
}

/**
 * The progress lines the server measures in money: "spend X more" (a minimum spend or a ladder
 * step, TIERED_SPEND) and an offer's free delivery (FREE_SHIPPING, which counts the goal basis like
 * every offer). Bundles, piece counts, gift choices and conflicts count pieces or nothing, so they
 * never say what money they count (local click-through 2026-12-13: "Add 1 more … (on product
 * prices after discounts)" on a bundle).
 */
const MONEY_GOALS = new Set(["TIERED_SPEND", "FREE_SHIPPING"]);

/** A goal counted in money (a minimum spend, a ladder step, an offer's free delivery). */
export function isMoneyGoal(line: ProgressRailLine | null | undefined): boolean {
  return Boolean(line && !line.quantity && MONEY_GOALS.has(line.mechanic));
}
