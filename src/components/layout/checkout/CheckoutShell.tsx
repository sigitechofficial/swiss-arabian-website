import type { CSSProperties, ReactNode } from "react";
import { GiftChoiceHost } from "@/features/promotions/components/GiftChoiceHost";
import { SkipLink } from "../SkipLink";
import { skipLink } from "@/styles/siteChrome";
import { CheckoutFooter, CheckoutHeader } from "./CheckoutChrome";

/**
 * The checkout's own frame (UAE-G854): the shopper is buying, so there is no menu, search, bag drawer
 * or newsletter to wander off to. A slim header (back to the bag, the logo, "Secure checkout") and a
 * footer with the store's policies and how to reach it. The header is not fixed: the page's own
 * sticky parts sit at the top of the screen (--site-header-h is 0 here).
 */
export function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex min-h-dvh flex-col bg-[var(--cream)] font-sans text-[var(--ink)]"
      style={{ "--site-header-h": "0px" } as CSSProperties}
    >
      <SkipLink className={skipLink} />
      <CheckoutHeader />
      <main id="main" className="flex min-h-[70dvh] flex-1 flex-col">
        {children}
      </main>
      <CheckoutFooter />
      <GiftChoiceHost />
    </div>
  );
}
