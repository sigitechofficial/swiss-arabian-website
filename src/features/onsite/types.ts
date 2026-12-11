/** A trigger the browser should time on this page (no content). */
export type OnsiteTrigger = {
  type: "dwell" | "scroll" | "page_view" | "exit_intent" | "idle";
  seconds?: number;
  scrollPercent?: number;
  /** idle: wait for a bag with items in it. */
  cartNotEmpty?: boolean;
  /** Reported with an idle moment: how many items the bag holds. */
  cartItems?: number;
};

/** A button link that opens the shopping assistant instead of leaving the page. */
export const ASSISTANT_LINK = "assistant:open";
/** The window event the assistant widget listens for. */
export const ASSISTANT_OPEN_EVENT = "sa:assistant-open";

import type { ResolvedDesign } from "./design/onsiteDesign";

export type OnsiteVisitSlot = "BAR" | "POPUP";

/** Where a message shows: the backend says so; older answers by their slot. */
export function visitSlotOf(message: Pick<OnsiteMessage, "visitSlot" | "slot" | "design">): OnsiteVisitSlot {
  if (message.visitSlot) return message.visitSlot;
  if (message.design) return message.design.layout.type === "bar" ? "BAR" : "POPUP";
  return message.slot === "BANNER" ? "BAR" : "POPUP";
}

/** The one message the backend decided to show. */
export type OnsiteMessage = {
  ruleId: string;
  slot: "POPUP" | "BANNER";
  /**
   * The place it takes in the visit (QA-89): a bar (in the header's announcement slot) or a popup /
   * slide-in. A visit can show one of each.
   */
  visitSlot?: OnsiteVisitSlot;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
  /** Designed in the admin playground: drawn instead of the plain title and text. */
  design?: ResolvedDesign;
};

export type OnsiteEventType = "SHOWN" | "CLICKED" | "DISMISSED";
