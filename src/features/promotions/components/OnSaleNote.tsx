"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useApplicablePromotions } from "../hooks/useApplicablePromotions";
import { onSaleNotes } from "../utils/onSaleNotes";

/**
 * Contract C9: on the bag, a short note per offer that skipped items already on sale. Nothing when
 * the server sends no such fact.
 */
export function OnSaleNote({ className }: { className?: string }) {
  const t = useShopCopy();
  const { data } = useApplicablePromotions();
  const notes = onSaleNotes({ snapshot: data?.promotions, offers: data?.offers }, t);
  if (!notes.length) return null;
  return (
    <div className={className} data-on-sale-note>
      {notes.map((note) => (
        <p className="m-0 mt-2 text-[0.75rem] leading-snug text-[var(--ink-muted,rgb(33_33_33/0.55))]" key={note}>
          {note}
        </p>
      ))}
    </div>
  );
}
