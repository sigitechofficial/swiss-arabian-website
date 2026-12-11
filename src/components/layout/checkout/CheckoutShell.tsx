import type { ReactNode } from "react";
import { GiftChoiceHost } from "@/features/promotions/components/GiftChoiceHost";
import { SkipLink } from "../SkipLink";
import { siteHeaderSpacer, skipLink } from "@/styles/siteChrome";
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
    // phones and tablets keep the slim checkout header. Below lg the header is not fixed, so the page's
    // sticky parts sit at the top (--site-header-h 0); on desktop they sit under the store header.
    <div className="flex min-h-dvh flex-col bg-[var(--cream)] font-sans text-[var(--ink)] max-lg:[--site-header-h:0px]">
      <SkipLink className={skipLink} />
      <div className="hidden lg:contents">
        <SiteHeader key="site-header" variant="minimal" />
        <div className={siteHeaderSpacer} aria-hidden="true" />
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
