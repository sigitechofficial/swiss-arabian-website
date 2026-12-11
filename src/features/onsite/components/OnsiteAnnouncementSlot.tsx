"use client";

import { useEffect, type ReactNode } from "react";
import { registerAnnouncementSlot, useOnsiteBar } from "../lib/onsiteBar";
import { OnsiteBarView } from "./OnsiteMessageView";

/**
 * The header's announcement slot (QA-90): the site's announcement bar, or, while a campaign bar is
 * on, that bar in its place. The announcement comes back when the bar is closed or ends. Inside the
 * header, so the header's measured height (--site-header-h) counts it and it never covers the
 * header. Each brand's header wraps its own announcement in it.
 */
export function OnsiteAnnouncementSlot({ children }: { children: ReactNode }) {
  const bar = useOnsiteBar();
  useEffect(() => registerAnnouncementSlot(), []);
  if (!bar) return <>{children}</>;
  // On phones the bar takes its own full-width row (QA-109: beside Swiss Arabian's Ship-to and
  // Language switchers it had 209px and squeezed to one letter per line). The switchers keep their row.
  return (
    <div data-onsite-slot="" className="min-w-0 w-full max-[600px]:col-[1/-1]">
      <OnsiteBarView message={bar.message} onDismiss={bar.onDismiss} onCta={bar.onCta} placement="slot" />
    </div>
  );
}
