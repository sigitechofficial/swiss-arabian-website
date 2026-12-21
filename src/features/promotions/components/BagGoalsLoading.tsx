"use client";

import type { ReactNode } from "react";
import { SkeletonBlock, SkeletonLine } from "@/components/ui/Skeleton";
import { useCartStore } from "@/stores/useCartStore";
import { useApplicablePromotions } from "../hooks/useApplicablePromotions";

/**
 * The bag's goals (delivery, gift, bundle) while their first answer loads: grey rows in their shape,
 * never an empty space the lines are then pushed down from (owner, 2026-12-17). Later answers keep
 * the goals on screen, so this shows once per bag.
 */
export function BagGoalsLoading({ children }: { children: ReactNode }) {
  const { data, isError, isLoading } = useApplicablePromotions();
  // Before the bag's own first answer there is no quote to ask the goals for: still loading.
  const unquoted = useCartStore((s) => s.lines.length > 0 && s.totals == null && !s.quoteFailed);
  const loading = isLoading || (unquoted && data === undefined && !isError);
  if (!loading) return <>{children}</>;
  return (
    <div className="flex flex-col gap-5 pt-1" aria-hidden="true" data-testid="bag-goals-loading">
      {[0, 1].map((row) => (
        <div key={row} className="flex items-start gap-3">
          <SkeletonBlock className="size-10 shrink-0 rounded-full" />
          <div className="grid min-w-0 flex-1 gap-2 pt-1">
            <SkeletonLine className="w-20 text-caption" />
            <SkeletonLine className="w-3/5 text-label" />
            {row === 0 ? <SkeletonBlock className="mt-1 h-1.5 w-full rounded-full" /> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
