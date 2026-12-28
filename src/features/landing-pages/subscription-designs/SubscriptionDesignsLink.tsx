"use client";

import { cardDesignsShown } from "../card-designs/onDevSite";
import { SUBSCRIPTION_DESIGNS_PATH } from "./designFiles";

/** Footer link to the subscription page prototypes, for the team to choose from. Remove with them. */
export function SubscriptionDesignsLink({ className }: { className?: string }) {
  if (!cardDesignsShown()) return null;
  return (
    // A plain link in a new tab: the prototypes are their own pages, outside the shop's languages and markets.
    <a
      href={SUBSCRIPTION_DESIGNS_PATH}
      target="_blank"
      rel="noopener"
      className={`underline underline-offset-2 ${className ?? ""}`}
    >
      Subscription designs
    </a>
  );
}
