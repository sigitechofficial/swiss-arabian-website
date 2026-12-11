import type { ReactNode } from "react";
import { GiftChoiceHost } from "@/features/promotions/components/GiftChoiceHost";
import { SkipLink } from "../SkipLink";
import { skipLink } from "@/styles/siteChrome";
import { LazyOverlays } from "../LazyOverlays";
import { SiteHeader } from "../SiteHeader";
import { CheckoutFooter, CheckoutHeader } from "./CheckoutChrome";

/**
 * The checkout's own frame (UAE-G854): the shopper is buying, so there is no menu, search, bag drawer
 * or newsletter to wander off to. A slim header (back to the bag, the logo, "Secure checkout") and a
 * footer with the store's policies and how to reach it. The header is not fixed: the page's own
 * sticky parts sit at the top of the screen (--site-header-h is 0 here).
 */
export function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    // Owner, 2026-12-11 ("yes ... for desktop"): on desktop the full store header (menu, search, bag);
    // phones and tablets keep the slim checkout header.
    // The store header is in the page's flow here (not fixed): it scrolls away like the top of a page,
    // so the order summary keeps the whole screen height for its sticky column. Pinned, it took 185px
    // and the summary's totals spilled below its card (owner screenshots, 2026-12-11).
    <div className="flex min-h-dvh flex-col bg-[var(--cream)] font-sans text-[var(--ink)] [--site-header-h:0px]">
      <SkipLink className={skipLink} />
      <div className="hidden lg:block [&_[data-navbar]]:static!">
        <SiteHeader key="site-header" variant="minimal" />
      </div>
      <div className="lg:hidden">
        <CheckoutHeader />
      </div>
      <main id="main" className="flex min-h-[70dvh] flex-1 flex-col">
        {children}
      </main>
      <CheckoutFooter />
      <GiftChoiceHost />
      {/* The store header's bag and search open here too (desktop). */}
      <LazyOverlays />
    </div>
  );
}
