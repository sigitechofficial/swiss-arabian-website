"use client";

import { useCallback, useState } from "react";

/**
 * A market change that waits for the shopper's yes while the bag holds items (UAE-G862: the bag
 * was swapped for the other market's without a word). `request` is what every switcher calls;
 * with an empty bag it switches at once, otherwise `pending` names the market asked for until
 * `confirm` (switch) or `cancel` (stay).
 */
export function useMarketSwitchConfirmation({
  marketId,
  switchMarket,
  bagItemCount,
}: {
  marketId: string | null;
  switchMarket: (id: string) => void;
  /** Read when asked, not when rendered: the bag may change in between. */
  bagItemCount: () => number;
}) {
  const [pending, setPending] = useState<string | null>(null);

  const request = useCallback(
    (id: string | null) => {
      if (!id || id === marketId) return;
      if (bagItemCount() > 0) {
        setPending(id);
        return;
      }
      switchMarket(id);
    },
    [bagItemCount, marketId, switchMarket],
  );

  const confirm = useCallback(() => {
    const id = pending;
    setPending(null);
    if (id) switchMarket(id);
  }, [pending, switchMarket]);

  const cancel = useCallback(() => setPending(null), []);

  return { pending, request, confirm, cancel };
}
