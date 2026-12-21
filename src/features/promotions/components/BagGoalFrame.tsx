import type { ReactNode } from "react";
import type { OfferIcon } from "../types/offerVoucher";
import { OfferGlyph } from "./OfferGlyph";
import { iconWell } from "./OffersForYou";

/** One line of the offer rail (delivery, gift): the offers sheet's icon well and kind, then its own text. */
export function BagGoalFrame({ icon, label, children }: { icon: OfferIcon; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${iconWell[icon]}`} aria-hidden="true">
        <OfferGlyph icon={icon} />
      </span>
      <div className="min-w-0 flex-1">
        <span className="mb-0.5 block font-sans text-caption leading-tight font-bold tracking-[0.12em] text-copper uppercase">
          {label}
        </span>
        {children}
      </div>
    </div>
  );
}
