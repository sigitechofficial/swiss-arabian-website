"use client";

import { formatMoney } from "@/lib/format/money";
import { bundleOfferCodesFor } from "../utils/setBundlePresentation";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { shopperLabel } from "../utils/shopperLabel";
import type { PromotionSnapshotV1 } from "../types/promotions";

/**
 * Which offer changed a line's price, under the line's name (QA-85, the owner: "see the promotion
 * with each product"): a tag icon, the offer's name and this line's share ("−⃃39.75", the line's
 * total for its quantity). Server numbers only; the tags of all lines add up to the offers' saving.
 * Two offers at most, then "+1". Read as one phrase each by screen readers.
 *
 * `amounts="several"` (Swiss Arabian bag and checkout; owner, 2026-12-25): a line with one offer
 * shows the offer's name only, since its old and new price already show the saving. With several
 * offers on the line, its bundle included, each keeps its amount, which says what each one gave.
 */
export function LineOfferTags({
  snapshot,
  line,
  currency,
  className,
  amounts = "always",
  format = formatMoney,
}: {
  snapshot: PromotionSnapshotV1 | null | undefined;
  line: { cartItemId?: string | null; sku?: string | null };
  currency: string | null;
  className?: string;
  /** When to write each offer's saving beside its name. */
  amounts?: "always" | "several";
  /** The brand's money format (Sapil passes its own, which drops ".00" like every Sapil price). */
  format?: (amount: number, currency: string) => string;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  if (!currency) return null;
  const allocation = (snapshot?.lineAllocations ?? []).find((row) =>
    line.cartItemId ? row.ref === line.cartItemId : Boolean(line.sku && row.sku === line.sku),
  );
  // A bundle offer is named by the line's bundle pill, not tagged again (QA-132).
  const bundleCodes = bundleOfferCodesFor(snapshot, line);
  const saving = (allocation?.parts ?? []).filter((part) => Number(part.amount) > 0);
  const parts = saving.filter((part) => !bundleCodes.includes(part.code));
  const withAmounts = amounts === "always" || saving.length > 1;
  if (!parts.length) return null;
  const shown = parts.slice(0, 2);
  const more = parts.length - shown.length;
  return (
    <ul className={`m-0 flex list-none flex-col gap-0.5 p-0 text-caption text-[var(--ink-2)] ${className ?? ""}`}>
      {shown.map((part) => {
        const amount = format(Number(part.amount), currency);
        // The offer's name in the page's language (QA-97), isolated so an English or Arabic
        // name never reorders the amount beside it.
        const name = shopperLabel(part, locale) || part.code;
        return (
          <li key={part.code} className="flex min-w-0 items-start gap-1.5" aria-label={withAmounts ? t("promotions.line.tag", { offer: name, amount }) : name}>
            <svg viewBox="0 0 16 16" className="mt-[3px] size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <path d="M8.6 1.5H14.5v5.9L7.4 14.5 1.5 8.6z" strokeLinejoin="round" />
              <circle cx="11.2" cy="4.8" r="1.1" />
            </svg>
            {/* Wraps instead of cutting the name off (QA-92 at 375). */}
            <span className="min-w-0 [overflow-wrap:anywhere]" aria-hidden="true">
              <bdi>{name}</bdi>
              {withAmounts ? (
                <>
                  {" · "}
                  <bdi dir="ltr" className="whitespace-nowrap">−{amount}</bdi>
                </>
              ) : null}
            </span>
          </li>
        );
      })}
      {more > 0 ? <li aria-hidden="true" className="ps-[18px]">+{more}</li> : null}
    </ul>
  );
}

/** The offers' saving on the whole bag: the sum of every line's tags (QA-85 "Total savings"). */
export function linesSaving(snapshot: PromotionSnapshotV1 | null | undefined): number {
  let total = 0;
  for (const row of snapshot?.lineAllocations ?? []) {
    for (const part of row.parts ?? []) {
      const amount = Number(part.amount);
      if (Number.isFinite(amount) && amount > 0) total += amount;
    }
  }
  return Math.round(total * 1000) / 1000;
}
