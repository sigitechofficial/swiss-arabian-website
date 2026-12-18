"use client";

import { LineOfferTags, linesSaving } from "@/features/promotions/components/LineOfferTags";
import { BundleLinePill } from "@/features/promotions/components/BundleLinePill";
import type { BundleLinePill as BundleLinePillFact } from "@/features/promotions/utils/setBundlePresentation";
import type { PromotionSnapshotV1 } from "@/features/promotions/types/promotions";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSavingsTotal } from "@/features/promotions/hooks/useGiftAwards";
import { useSapilMoney, type SapilMoney } from "../commerce/shared";

/**
 * Which offer changed a line's price (QA-85, the owner: "see the promotion with each product"): the
 * shared LineOfferTags (server allocations, names in the page's language), set in Sapil's type. It
 * leaves out the bundle a line is part of, which the line's bundle pill names (QA-132, shared rule).
 * Amounts in Sapil's money style ("−⃃21", not "−⃃21.00"), like every other Sapil price.
 */
export function SapilLineOfferTags({
  snapshot,
  line,
  currency,
  notAdded = true,
}: {
  snapshot: PromotionSnapshotV1 | null | undefined;
  line: { cartItemId?: string | null; sku?: string | null } | undefined;
  currency: string | null | undefined;
  /** As LineOfferTags: the line's product discount this bag did not add (bag and checkout only). */
  notAdded?: boolean;
}) {
  const money = useSapilMoney();
  if (!line) return null;
  return (
    <LineOfferTags
      snapshot={snapshot}
      line={line}
      currency={currency ?? null}
      format={money}
      notAdded={notAdded}
      notAddedClassName="!text-sapil-muted !font-[400]"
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
): { label: string; value: string; amount: number } | null {
  const shop = useShopCopy();
  const saving = useSavingsTotal(snapshot, currency ?? null, linesSaving(snapshot));
  if (saving == null || !currency) return null;
  // No minus: "Total savings ⃃47.25" is an amount saved, not a deduction (QA-133, both brands).
  return { label: shop("promotions.totalSavings"), value: money(saving, currency), amount: saving };
}

/** A line's bundle pill: the shared wording (QA-122, "Bundle · 15% off"), in the Sapil blue. */
export function SapilBundlePill({ pill }: { pill: BundleLinePillFact | null | undefined }) {
  if (!pill) return null;
  return (
    <BundleLinePill
      pill={pill}
      className="mb-[4px] font-sapil-sans [&>span]:!rounded-full [&>span]:!text-[12px] [&>span]:!font-[600] [&>span]:!tracking-normal [&>span.bg-copper]:!bg-sapil-accent [&>span.bg-copper]:!text-sapil-white [&>span:not(.bg-copper)]:!bg-sapil-accent-soft [&>span:not(.bg-copper)]:!text-sapil-accent"
    />
  );
}
