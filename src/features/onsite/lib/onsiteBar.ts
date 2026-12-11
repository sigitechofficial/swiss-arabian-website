"use client";

import { useSyncExternalStore } from "react";
import type { OnsiteMessage } from "../types";

/**
 * The campaign bar on screen, shared between the host that decides it (OnsiteMessageHost) and the
 * header's announcement slot that draws it (OnsiteAnnouncementSlot). A bar is page chrome (QA-90):
 * it takes the announcement bar's place inside the header, so the header's own height
 * (--site-header-h) counts it and nothing covers the header.
 *
 * `slots` counts the announcement slots on the page. Where a page has none (a page with its own
 * header), the host draws the bar along the bottom of the screen instead.
 */
export type OnsiteBarState = {
  message: OnsiteMessage;
  onDismiss: () => void;
  onCta: () => void;
};

let bar: OnsiteBarState | null = null;
let slots = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setOnsiteBar(next: OnsiteBarState | null): void {
  if (next === bar) return;
  bar = next;
  emit();
}

/** An announcement slot mounted (returns its unmount). */
export function registerAnnouncementSlot(): () => void {
  slots += 1;
  emit();
  return () => {
    slots -= 1;
    emit();
  };
}

export function useOnsiteBar(): OnsiteBarState | null {
  return useSyncExternalStore(subscribe, () => bar, () => null);
}

/** Whether the page has a header announcement slot for the bar. */
export function useHasAnnouncementSlot(): boolean {
  return useSyncExternalStore(subscribe, () => slots > 0, () => false);
}

/**
 * When a bar's countdown to its offer's end reaches zero the bar goes (the offer has ended). Null
 * when it has no such countdown.
 */
export function barEndsAt(message: OnsiteMessage): number | null {
  const blocks = message.design?.blocks ?? [];
  for (const block of blocks) {
    if (block.type === "countdown" && block.source === "offer" && block.endsAt) {
      const end = new Date(block.endsAt).getTime();
      if (!Number.isNaN(end)) return end;
    }
  }
  return null;
}
