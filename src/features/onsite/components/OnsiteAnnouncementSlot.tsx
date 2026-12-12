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
/**
 * Below this width the brand's header is its phone layout, where a campaign bar takes its own
 * full-width row. Written out in full: Tailwind builds only class names it can read.
 */
const PHONE_ONLY: Record<600 | 760, string> = {
  600: "min-[601px]:hidden",
  760: "min-[761px]:hidden",
};

export function OnsiteAnnouncementSlot({
  children,
  phoneMaxWidth = 600,
}: {
  children: ReactNode;
  /** The brand header's phone breakpoint (Swiss Arabian 600, Sapil 760). */
  phoneMaxWidth?: 600 | 760;
}) {
  const bar = useOnsiteBar();
  useEffect(() => registerAnnouncementSlot(), []);
  if (!bar) return <>{children}</>;
  // On phones the bar takes its own full-width row (QA-109: beside Swiss Arabian's Ship-to and
  // Language switchers it had 209px and squeezed to one letter per line), so the announcement keeps
  // its place beside the switchers (owner 2026-12-13: it vanished). Wider screens have one row: the
  // bar takes the announcement's place there.
  return (
    <>
      <div data-onsite-slot="" className="min-w-0 w-full max-[600px]:col-[1/-1]">
        <OnsiteBarView message={bar.message} onDismiss={bar.onDismiss} onCta={bar.onCta} placement="slot" />
      </div>
      <div data-onsite-slot-announcement="" className={`min-w-0 ${PHONE_ONLY[phoneMaxWidth]}`}>
        {children}
      </div>
    </>
  );
}
