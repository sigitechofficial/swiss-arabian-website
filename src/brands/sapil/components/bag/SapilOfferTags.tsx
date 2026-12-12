"use client";

import { LineOfferTags, linesSaving } from "@/features/promotions/components/LineOfferTags";
import { BundleLinePill } from "@/features/promotions/components/BundleLinePill";
import type { BundleLinePill as BundleLinePillFact } from "@/features/promotions/utils/setBundlePresentation";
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
  exclude = [],
}: {
  snapshot: PromotionSnapshotV1 | null | undefined;
  line: { cartItemId?: string | null; sku?: string | null } | undefined;
  currency: string | null | undefined;
  /** offers this line already names another way (its bundle pill): not tagged twice (QA-132) */
  exclude?: readonly string[];
}) {
  if (!line) return null;
  return (
    <LineOfferTags
      snapshot={withoutOffers(snapshot, exclude)}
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
  // No minus: "Total savings ⃃47.25" is an amount saved, not a deduction (QA-133, both brands).
  return { label: shop("promotions.totalSavings"), value: money(saving, currency) };
}

/** The snapshot with the given offers' parts left out of the line allocations (the saving totals are not touched). */
export function withoutOffers(
  snapshot: PromotionSnapshotV1 | null | undefined,
  codes: readonly string[],
): PromotionSnapshotV1 | null | undefined {
  if (!snapshot || !codes.length) return snapshot;
  return {
    ...snapshot,
    lineAllocations: (snapshot.lineAllocations ?? []).map((row) =>
      row.parts ? { ...row, parts: row.parts.filter((part) => !codes.includes(part.code)) } : row,
    ),
  };
}

/** A line's bundle pill: the shared wording (QA-122, "Part of a bundle · 15% off"), in Sapil's navy. */
export function SapilBundlePill({ pill }: { pill: BundleLinePillFact | null | undefined }) {
  if (!pill) return null;
  return (
    <BundleLinePill
      pill={pill}
      className="mb-[4px] font-sapil-sans [&>span]:!rounded-full [&>span]:!text-[12px] [&>span]:!font-[600] [&>span]:!tracking-normal [&>span.bg-copper]:!bg-sapil-accent [&>span.bg-copper]:!text-sapil-white [&>span:not(.bg-copper)]:!bg-sapil-accent-soft [&>span:not(.bg-copper)]:!text-sapil-accent"
    />
  );
}
