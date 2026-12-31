"use client";

import { useAnnouncementBar, useCmsGlobalRegion } from "@/features/cms/hooks/useCmsGlobalRegion";
import { SapilMarketMenu } from "./SapilMarketMenu";
import { SapilTopBar } from "./SapilTopBar";

/**
 * The store's top bar with its data: the market's announcement (CMS) and the "Ship to" and language dropdowns.
 * One bar for both page designs (owner 2026-12-31: Design 2 keeps Design 1's top bar and its dropdowns).
 */
export function SapilStoreTopBar() {
  const announcement = useAnnouncementBar();
  // The row loads in the browser once the market is known. Until its data arrives, hold its height (server HTML
  // included) so the page doesn't jump (CLS); a market without one collapses the space once the answer is in.
  const region = useCmsGlobalRegion("announcement-bar");
  const pending = !region.data && !region.isError;
  return (
    <SapilTopBar
      items={pending ? [] : announcement.items}
      intervalMs={announcement.rotationIntervalMs}
      lang={announcement.otherLanguage}
      pending={pending}
      tools={<SapilMarketMenu compact />}
    />
  );
}
