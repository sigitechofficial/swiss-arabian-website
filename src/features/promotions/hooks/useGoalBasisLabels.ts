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
  return { paid: t("promotions.basis.paid"), goal: t("promotions.basis.goal") };
}

/** A goal counted in money (a minimum spend or a ladder step), not in pieces. */
export function isMoneyGoal(line: ProgressRailLine | null | undefined): boolean {
  return Boolean(line && line.mechanic !== "QUANTITY" && !line.quantity && line.mechanic !== "CONFLICT");
}
