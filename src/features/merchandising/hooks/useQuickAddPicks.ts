"use client";

import { useEffect, useMemo, useState } from "react";
import { useApplicablePromotions } from "@/features/promotions/hooks/useApplicablePromotions";
import { useCartStore } from "@/stores/useCartStore";

/**
 * How long a rail waits for the bag's offers once they can be asked for (the bag has its id),
 * before it shows without them (fail open). Counted from then, not from the page load: the offers
 * are only asked after the bag syncs (on dev ~4 s in, answered ~3 s later).
 */
export const QUICK_ADD_WAIT_MS = 4000;
/** Bag edits change the offer picks in bursts: the rail asks again once they settle. */
export const QUICK_ADD_DEBOUNCE_MS = 300;

/**
 * The products the offer quick-add list shows for this bag (QA-70, one product in one list per
 * page): the same `/storefront/promotions/applicable` answer and the same rule the list uses
 * (`usePromotionQuickAdd`: shown when it has a heading and products). Other bag rails leave
 * these out.
 *
 * `settled` is false until that answer (or its error) is in, so a rail does not first show a
 * product and then drop it. A bag whose lines are known before its id (they load from the device
 * first) waits for the id too. No lines, an error, or `QUICK_ADD_WAIT_MS` after the bag has its id
 * without an answer: no ids, and the rail shows in full. `ids` are sorted (the same set is the same request) and
 * follow changes after `QUICK_ADD_DEBOUNCE_MS`; `shownIds` is the list as it is now, for
 * filtering on screen at once.
 */
export function useQuickAddPicks(): {
  ids: string[];
  shownIds: ReadonlySet<string>;
  shownIdList: string[];
  settled: boolean;
} {
  const cartId = useCartStore((s) => s.cartId);
  const hasLines = useCartStore((s) => s.lines.length > 0);
  const applicable = useApplicablePromotions();
  const recommendations = applicable.data?.recommendations;

  const key = useMemo(() => {
    if (!recommendations?.heading) return "";
    return [...new Set(recommendations.products.map((p) => p.productId).filter(Boolean))].sort().join(",");
  }, [recommendations]);

  const answered = !hasLines || applicable.isSuccess || applicable.isError || applicable.data != null;
  const [waitedOut, setWaitedOut] = useState(false);
  useEffect(() => {
    // The clock starts once the offers can be asked for: before the bag has its id, they are not.
    if (answered || !cartId) return;
    const timer = setTimeout(() => setWaitedOut(true), QUICK_ADD_WAIT_MS);
    return () => clearTimeout(timer);
  }, [answered, cartId]);

  const [debouncedKey, setDebouncedKey] = useState(key);
  useEffect(() => {
    if (key === debouncedKey) return;
    const timer = setTimeout(() => setDebouncedKey(key), QUICK_ADD_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [key, debouncedKey]);

  const ids = useMemo(() => (debouncedKey ? debouncedKey.split(",") : []), [debouncedKey]);
  const shownIdList = useMemo(() => (key ? key.split(",") : []), [key]);
  const shownIds = useMemo(() => new Set(shownIdList), [shownIdList]);
  // Settled once the answer is in and the ids sent match it (a rail never asks with a list
  // about to change), or once the wait ran out.
  return { ids, shownIds, shownIdList, settled: (answered && debouncedKey === key) || waitedOut };
}
