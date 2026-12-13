"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { startScrollIfLong } from "@/components/layout/TopbarTicker";
import type { AnnouncementItem } from "@/features/cms/hooks/useCmsGlobalRegion";
import { resolveCmsLink } from "@/features/cms/utils/resolveCmsLink";
import { AnnouncementBar } from "../../ui";
import { SapilLink } from "../shared/SapilLink";

const DEFAULT_INTERVAL_MS = 4500;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** `**words**` in a CMS message are set in bold (v9 `.announce b`). */
export function emphasized(message: string): ReactNode[] {
  return message.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;

/**
 * v9 `.announce` from the market's announcement bar (CMS). Several messages
 * take turns, with no control button (the user's choice, 17 Nov 2026): the
 * rotation waits while the pointer or keyboard focus is on the bar, and it
 * doesn't run at all with reduced motion. The bar is not a live region: a screen
 * reader reads the message where it is instead of hearing every change. None
 * renders nothing.
 */
export function SapilAnnouncement({
  items,
  intervalMs,
  lang,
}: {
  items: AnnouncementItem[];
  intervalMs?: number | null;
  /** The messages' language when it is not the page's (a default-language fallback). */
  lang?: string | null;
}) {
  // A line longer than its cell slides once to its end, as on Swiss Arabian (tester B13-2: "New: Th…"
  // was cut at 375 in Arabic). Reduced motion keeps the one-line ellipsis.
  const holder = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(items.length);
  if (count !== items.length) {
    setCount(items.length);
    setIndex(0);
  }
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);
  const [holding, setHolding] = useState(false);
  const rotates = items.length > 1;
  const running = rotates && !reducedMotion && !holding;

  const current = items[index] ?? items[0];
  const [slideMs, setSlideMs] = useState(0);
  useEffect(() => {
    // The shown line slides when longer than its cell; the next one waits for the slide.
    setSlideMs(startScrollIfLong((holder.current?.firstElementChild as HTMLElement | null) ?? null));
  }, [current?.message]);

  useEffect(() => {
    if (!running) return;
    const ms = Math.max(
      Math.min(30000, Math.max(2000, intervalMs ?? DEFAULT_INTERVAL_MS)),
      slideMs ? slideMs + 1200 : 0,
    );
    const id = window.setInterval(() => setIndex((i) => (i + 1) % items.length), ms);
    return () => window.clearInterval(id);
  }, [running, items.length, intervalMs, slideMs]);

  const item = current;
  if (!item) return null;
  const href = resolveCmsLink(item.link) ?? undefined;
  return (
    <div
      ref={holder}
      {...(rotates
        ? {
            onMouseEnter: () => setHolding(true),
            onMouseLeave: () => setHolding(false),
            onFocus: () => setHolding(true),
            onBlur: (event: React.FocusEvent<HTMLDivElement>) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHolding(false);
            },
          }
        : {})}
    >
      <AnnouncementBar href={href} LinkComponent={SapilLink}>
        {/* Its own direction and language: a default-language line on another language's page
            (owner 2026-12-13). */}
        <span data-ticker-text dir="auto" lang={lang ?? undefined}>
          {emphasized(item.message)}
        </span>
      </AnnouncementBar>
    </div>
  );
}
