"use client";

import { ChevronRight } from "lucide-react";
import { firstOwnText } from "@/lib/i18n/messages";
import { productNameWords } from "@/lib/i18n/wordCase";
import type { useShopHasOwnText } from "@/lib/i18n/ShopLocaleProvider";
import type { useShopCopy } from "@/lib/i18n/useShopCopy";
import { BagGoalFrame } from "./BagGoalFrame";

/**
 * The bag's free gift, like the other goals: it names the gift, or opens the choices while one is still to be chosen.
 * A chosen gift is changed from its own row (UAE-G1179: the bag showed "Change gift" here and on the row).
 */
export function GiftGoal({
  names,
  choose,
  t,
  hasOwn,
}: {
  names: string[];
  choose: (() => void) | null;
  t: ReturnType<typeof useShopCopy>;
  hasOwn: ReturnType<typeof useShopHasOwnText>;
}) {
  return (
    <BagGoalFrame icon="gift" label={t("promo.tag.gift")}>
      <p className="m-0 font-sans text-label leading-[18px] text-[var(--ink)]">
        {!choose && names.length > 0 ? <GiftUnlockedLine t={t} hasOwn={hasOwn} names={names} /> : t("promotions.gift.waiting")}
      </p>
      {choose ? (
        <button
          type="button"
          onClick={choose}
          className="-mb-2 inline-flex min-h-11 cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-sans text-label font-semibold text-copper underline underline-offset-4"
        >
          {t("promotions.gift.choose")}
          <ChevronRight size={14} className="shrink-0 rtl:-scale-x-100" aria-hidden="true" />
        </button>
      ) : null}
    </BagGoalFrame>
  );
}

/**
 * "Free gift unlocked: {name}" where the page's language has that sentence; otherwise its own plain
 * sentence, whole, with the gift's name on its own line, never an Arabic name inside English (B15-2).
 */
export function GiftUnlockedLine({
  t,
  hasOwn,
  names,
}: {
  t: ReturnType<typeof useShopCopy>;
  hasOwn: ReturnType<typeof useShopHasOwnText>;
  names: string[];
}) {
  // Product names as the shop writes them everywhere else ("Obsession Of Oud"), not as stored in capitals.
  const name = names.map(productNameWords).join(", ");
  const key = firstOwnText(hasOwn, ["promotions.gift.unlockedNamed", "promotions.gift.waiting"] as const);
  if (key === "promotions.gift.unlockedNamed") {
    return <span className="min-w-0">{t(key, { name })}</span>;
  }
  return (
    <span className="min-w-0">
      {t(key)}
      <span className="block font-normal text-[var(--ink-2)]" data-gift-name="">
        {name}
      </span>
    </span>
  );
}
