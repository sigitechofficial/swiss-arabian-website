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
    // Relative, not static: in the flow all the same, but its stacking order still applies. Static,
    // its blur made it a layer at the page's own level, and the order summary and the "Don't miss
    // this" cards drew over its open menu (owner screenshot, 2026-12-21).
    <div className="flex min-h-dvh flex-col bg-[var(--cream)] font-sans text-[var(--ink)] [--site-header-h:0px]">
      <SkipLink className={skipLink} />
      <div className="hidden lg:block [&_[data-navbar]]:relative!">
        <SiteHeader key="site-header" variant="minimal" />
      </div>
      <div className="lg:hidden">
        <CheckoutHeader />
      </div>
      <main id="main" className="flex min-h-[70dvh] flex-1 flex-col">
        {children}
      </main>
      <CheckoutFooter />
      {/* As on the rest of the site: the choice never opens by itself over the side bag (owner,
          2026-12-17); here it did, and the gifts and the bag showed at once (2026-12-21). */}
      <GiftChoiceHost revealOverBag={false} />
      {/* The store header's bag and search open here too (desktop). */}
      <LazyOverlays />
    </div>
  );
}
