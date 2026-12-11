"use client";

import { LineOfferTags, linesSaving } from "@/features/promotions/components/LineOfferTags";
import type { PromotionSnapshotV1 } from "@/features/promotions/types/promotions";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSavingsTotal } from "@/features/promotions/hooks/useGiftAwards";
import type { SapilMoney } from "../commerce/shared";

/**
 * Which offer changed a line's price (QA-85, the owner: "see the promotion with each product"): the
 * shared LineOfferTags (server allocations, names in the page's language), set in Sapil's type.
 */
export function SapilLineOfferTags({
  snapshot,
  line,
  currency,
}: {
  snapshot: PromotionSnapshotV1 | null | undefined;
  line: { cartItemId?: string | null; sku?: string | null } | undefined;
  currency: string | null | undefined;
}) {
  if (!line) return null;
  return (
    <LineOfferTags
      snapshot={snapshot}
      line={line}
      currency={currency ?? null}
      className="mb-[4px] !text-[12px] !leading-[1.4] !text-sapil-ok font-[500] font-sapil-sans"
    />
  );
}

/**
 * "Total savings": every line's offer tags plus each free gift's catalogue value (owner, 2026-12-11:
 * "Count the gift"); sale prices are not counted. The shared useSavingsTotal does the counting, so
 * Sapil and Swiss Arabian add up the same way. Null when nothing is saved.
 */
export function useSapilSavings(
  snapshot: PromotionSnapshotV1 | null | undefined,
  currency: string | null | undefined,
  money: SapilMoney,
): { label: string; value: string } | null {
  const shop = useShopCopy();
  const saving = useSavingsTotal(snapshot, currency ?? null, linesSaving(snapshot));
  if (saving == null || !currency) return null;
  return { label: shop("promotions.totalSavings"), value: `−${money(saving, currency)}` };
}
