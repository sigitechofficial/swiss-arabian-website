"use client";

import { couponError } from "@/styles/cartChrome";
import { useStoreCreditOption, type StoreCreditOptionProps } from "../hooks/useStoreCreditOption";

/** Pay with store credit: a box above the payment methods, with the balance at its end (Shopify). */
export function StoreCreditOption(props: StoreCreditOptionProps) {
  const option = useStoreCreditOption(props);
  if (!option) return null;
  return (
    <div className="rounded-xl border border-[var(--line,#d9ccb4)] bg-white px-4 py-3.5" data-store-credit="">
      <label className="flex cursor-pointer items-start gap-3 has-disabled:cursor-default">
        <input
          type="checkbox"
          className="mt-0.5 size-[18px] shrink-0 accent-copper"
          checked={option.selected}
          disabled={option.disabled}
          aria-busy={option.busy || undefined}
          aria-describedby="checkout-store-credit-note"
          onChange={(event) => option.toggle(event.target.checked)}
        />
        <span className="block min-w-0 flex-1">
          <span className="block text-body-sm font-semibold text-[var(--ink)]">{option.label}</span>
          <span id="checkout-store-credit-note" className="mt-0.5 block text-caption text-[var(--ink-2)]">
            {option.note}
          </span>
        </span>
        <bdi className="shrink-0 text-body-sm font-semibold text-[var(--ink)] tabular-nums">{option.balance}</bdi>
      </label>
      {option.error ? (
        <p className={couponError} role="alert">
          {option.error}
        </p>
      ) : null}
    </div>
  );
}
