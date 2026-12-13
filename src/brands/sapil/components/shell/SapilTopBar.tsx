"use client";

import type { ReactNode } from "react";
import type { AnnouncementItem } from "@/features/cms/hooks/useCmsGlobalRegion";
import { cx } from "../../ui/shared";
import { SapilAnnouncement } from "./SapilAnnouncement";
import { OnsiteAnnouncementSlot } from "@/features/onsite/components/OnsiteAnnouncementSlot";
import { useOnsiteBar } from "@/features/onsite/lib/onsiteBar";

export type SapilTopBarProps = {
  /** The market's announcement messages (CMS); none leaves the centre empty. */
  items: AnnouncementItem[];
  intervalMs?: number | null;
  /** The announcement is still loading: hold the bar's height (no layout shift). */
  pending?: boolean;
  /** The "Ship to" and language dropdowns: at the end of the bar (on phones only when there is no message). */
  tools?: ReactNode;
  /** The messages' language when it is not the page's (a default-language fallback). */
  lang?: string | null;
};

/**
 * The bar above the header, like Swiss Arabian's top bar in the v9 `.announce`
 * look (mint, 41px, centred text): the announcement in the middle and the market
 * and language dropdowns at the end (right in LTR, left in RTL). It always shows,
 * on every screen, messages or not. Below 760px there is room for one of the two:
 * the announcement when there is one, else the dropdowns, centred (the phone menu
 * has them too). It sits above the sticky header so the dropdown lists open over it.
 */
export function SapilTopBar({ items, intervalMs, lang, pending = false, tools }: SapilTopBarProps) {
  // A campaign bar takes the announcement's place while it shows (QA-90), so it counts as one.
  const campaignBar = useOnsiteBar() !== null;
  const hasMessage = items.length > 0 || campaignBar;
  return (
    <div
      data-sapil-topbar=""
      className={cx(
        // The switchers keep their own width and the message gives way (tester B13-1: at 768 the
        // switchers ran under the centred message). The message stays centred while there is room.
        "relative z-[50] bg-sapil-p-mint text-sapil-ink min-h-[41px] grid grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center max-760:grid-cols-1",
      )}
    >
      <span aria-hidden="true" className="max-760:hidden" />
      <div className={cx("min-w-0", !hasMessage && !pending && "max-760:hidden")} data-sapil-topbar-message="">
        <OnsiteAnnouncementSlot phoneMaxWidth={760}>
          {pending ? (
            <div aria-hidden="true" data-sapil-reserve="announce" className="h-[41px]" />
          ) : items.length > 0 ? (
            <SapilAnnouncement items={items} intervalMs={intervalMs} lang={lang} />
          ) : null}
        </OnsiteAnnouncementSlot>
      </div>
      <div
        className={cx(
          "flex items-center justify-end ps-[8px] pe-[16px]",
          hasMessage || pending ? "max-760:hidden" : "max-760:justify-center max-760:px-[16px] max-760:py-[5px]",
        )}
        data-sapil-topbar-tools=""
      >
        {tools}
      </div>
    </div>
  );
}
