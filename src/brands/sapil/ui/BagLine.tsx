import type { ReactNode } from "react";
import { DefaultLink, tintStyle, type SapilLinkComponent, type SapilTint } from "./shared";
import { QuantityStepper } from "./QuantityStepper";

export type BagLineProps = {
  name: string;
  href: string;
  /** omitted: the tile shows without a bottle */
  imageSrc?: string;
  /** e.g. "Juicy Pleasures · AED 63 each" */
  detail: ReactNode;
  tile?: SapilTint;
  quantity: number;
  onQuantityChange: (next: number) => void;
  /** line total, formatted */
  total: ReactNode;
  /** struck-out full line price */
  was?: ReactNode;
  onRemove: () => void;
  /** most the line can hold (stock); the + button stops there */
  max?: number;
  /** quantity can't change (e.g. the item is unavailable) */
  disabled?: boolean;
  /** extra lines under the stepper: bundle tags, stock notes */
  extra?: ReactNode;
  /** translated wording (no English default: every page passes its language's words) */
  labels: {
    /** the bin's tooltip ("Remove") */
    remove: string;
    /** the bin's name for screen readers ("Remove Mystic Elixir") */
    removeItem: string;
    /** read before the struck-out price by screen readers ("was ⃃396"); not shown */
    was: string;
    stepper: { group: string; decrease: string; increase: string; remove?: string };
  };
  LinkComponent?: SapilLinkComponent;
};

/** v9 `.bline`: one bag line in the drawer (tile, serif name, tinted stepper, total, remove bin). */
export function BagLine({
  name,
  href,
  imageSrc,
  detail,
  tile,
  quantity,
  onQuantityChange,
  total,
  was,
  onRemove,
  max,
  disabled,
  extra,
  labels,
  LinkComponent = DefaultLink,
}: BagLineProps) {
  return (
    <div
      style={tintStyle("--sapil-tile", tile)}
      className="grid grid-cols-[72px_minmax(0,1fr)_auto] gap-[14px] py-[16px] border-b border-sapil-line items-center"
    >
      <LinkComponent
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="aspect-square rounded-sapil-sm bg-sapil-tile grid place-items-center"
      >
        {imageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element -- presentational kit
          <img src={imageSrc} alt="" className="h-[84%] object-contain" />
        ) : null}
      </LinkComponent>
      <div>
        <LinkComponent href={href} className="block [transition:color_.18s] hover:text-sapil-accent">
          <b className="font-sapil-serif font-[400] text-[18px] block leading-[1.2]">{name}</b>
        </LinkComponent>
        <small className="text-[13px] text-sapil-muted">{detail}</small>
        <br />
        <QuantityStepper
          variant="tinted"
          value={quantity}
          onChange={onQuantityChange}
          min={1}
          max={max}
          removeAtMin
          disabled={disabled}
          labels={labels.stepper}
        />
        {extra}
      </div>
      <div className="text-end">
        <span className="font-[600] tabular-nums">
          {total}
          {was && (
            <s className="block text-[13px] font-[400] text-sapil-muted">
              <span className="sr-only">{labels.was} </span>
              {was}
            </s>
          )}
        </span>
        {/* A bin instead of the word (owner 2026-12-14): its lid lifts on hover or keyboard focus
            and it presses in on click; still named "Remove <product>" for screen readers. Blue on
            white, white on blue when hovered, like every Sapil icon (owner 2026-12-15). */}
        <button
          type="button"
          onClick={onRemove}
          aria-label={labels.removeItem}
          title={labels.remove}
          className="group/bin ms-auto mt-[6px] me-[-8px] grid size-[40px] place-items-center rounded-full text-sapil-accent [transition:color_.18s,background-color_.18s,transform_.12s] hover:bg-sapil-accent hover:text-sapil-white focus-visible:bg-sapil-accent focus-visible:text-sapil-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapil-accent active:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          <svg viewBox="0 0 24 24" className="size-[20px] overflow-visible" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <g className="origin-[19px_6px] [transition:transform_.2s_ease] group-hover/bin:-translate-y-[1.5px] group-hover/bin:-rotate-[14deg] group-focus-visible/bin:-translate-y-[1.5px] group-focus-visible/bin:-rotate-[14deg] motion-reduce:transition-none">
              <path d="M4 6h16" />
              <path d="M9.5 6V4.5c0-.6.4-1 1-1h3c.6 0 1 .4 1 1V6" />
            </g>
            <path d="M6 6.5l.9 12.6c.1 1 .9 1.9 2 1.9h6.2c1.1 0 1.9-.9 2-1.9L18 6.5" />
            <path d="M10 10.5v6M14 10.5v6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
