"use client";

import type { AccentClass } from "./accentClass";
import { useApplicablePromotions } from "@/features/promotions/hooks/useApplicablePromotions";
import { compactProgressView } from "@/features/promotions/utils/progressView";
import { hasGiftToChoose } from "@/features/promotions/utils/giftWithPurchase";

/**
 * Under "Added to your bag": what the bag is now one step from ("Add 1 more to get 20% off"), or what
 * it has just earned, in the server's own sentence. The same quote and the same decision as the bag
 * drawer's progress rail (`compactProgressView`), so the chat never works an offer out itself. It
 * follows the bag: a later change to the bag changes the line. Nothing when no offer is in reach.
 */
export function ChatBagNext({ accent }: { accent: AccentClass }) {
  const { data } = useApplicablePromotions();
  // A gift still to choose is asked for by the chat bag's gift section, never as this line as well.
  const view = compactProgressView(data?.progress, { giftToChoose: hasGiftToChoose(data?.promotions) });
  if (view.kind === "none") return null;
  const sentence = view.kind === "saved" ? view.headline : (view.headline ?? view.note);
  if (!sentence) return null;
  const meter = view.kind === "rail" ? view.meter : null;
  return (
    <div data-assistant-bag-next aria-live="polite" className="space-y-1.5 rounded-xl bg-[#f6ece0] px-3 py-2 text-caption leading-snug">
      <p dir="auto" className="m-0 font-medium">
        {sentence}
      </p>
      {meter != null ? (
        <span
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(meter)}
          aria-valuetext={sentence}
          className="block h-1 overflow-hidden rounded-full bg-white/80"
        >
          <span className={`block h-full rounded-full ${accent}`} style={{ width: `${Math.round(meter)}%` }} />
        </span>
      ) : null}
    </div>
  );
}
