"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Subscription emails link to a step of the account page with an anchor ("Skip this month" →
 * `#skip`, "Cancel your subscription" → `#cancel`, "Update your card" → `#payment-method`). When the
 * page opens with that anchor and the step is offered, open it once and bring it into view. An
 * anchor that matched nothing left the customer at the top of the page (F61, F66).
 */
export function useEmailLinkAnchor(
  anchor: string,
  offered: boolean,
  open: () => void,
  target: RefObject<HTMLElement | null>,
) {
  const handled = useRef(false);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  });
  useEffect(() => {
    if (handled.current || !offered || window.location.hash !== `#${anchor}`) return;
    handled.current = true;
    openRef.current();
    requestAnimationFrame(() => target.current?.scrollIntoView({ block: "center" }));
  }, [anchor, offered, target]);
}
