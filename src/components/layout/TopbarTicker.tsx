"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { AnimatePresence, m } from "framer-motion";
import { useMotionReady } from "@/lib/motion/motionReady";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";
import { useAnnouncementBar } from "@/features/cms/hooks/useCmsGlobalRegion";
import { resolveCmsLink } from "@/features/cms/utils/resolveCmsLink";
import { topbarTicker, topbarTickerLine } from "@/styles/siteChrome";
import { AnnouncementText, announcementPlainText } from "@/features/cms/utils/announcementText";

const DEFAULT_INTERVAL_MS = 3500;
/** How fast a message too long for its cell slides (px per second), and the rest after it. */
const SCROLL_PX_PER_S = 40;
const AFTER_SCROLL_MS = 1200;

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * A message wider than its cell slides once to its end so the whole of it can be read (QA-19: on a
 * phone "Orders will be delivered within 3-7 working days" showed less than half, and the full
 * text was only in a tooltip, no use on touch). Returns how long the slide takes (0: it fits, or
 * the shopper asked for less motion and keeps the ellipsis).
 */
export function startScrollIfLong(line: HTMLElement | null): number {
  const text = line?.querySelector<HTMLElement>("[data-ticker-text]");
  if (!line || !text) return 0;
  text.style.removeProperty("display");
  text.style.removeProperty("animation");
  // Read layout once without the slide (also restarts it when called again for the same text).
  void text.offsetWidth;
  const overflow = line.scrollWidth - line.clientWidth;
  if (overflow <= 1 || prefersReducedMotion()) return 0;
  const rtl = getComputedStyle(line).direction === "rtl";
  // The slide is the middle 64% of the animation (keyframes topbar-ticker-scroll).
  const ms = Math.round(((overflow / SCROLL_PX_PER_S) * 1000) / 0.64);
  text.style.display = "inline-block";
  text.style.setProperty("--ticker-shift", `${rtl ? overflow : -overflow}px`);
  text.style.animation = `topbar-ticker-scroll ${ms}ms linear 1 both`;
  return ms;
}

/**
 * Slides the line (or, with `firstChild`, the ref's first child) when it is longer than its cell: for
 * each new message, and again whenever the line's width changes, so a long message still slides after
 * the bar gets narrower (B14-1: a tablet turned to portrait kept the start cut until a reload).
 * Returns the slide time (0: it fits, or the shopper asked for less motion).
 */
export function useSlideIfLong(
  ref: RefObject<HTMLElement | null>,
  message: unknown,
  options: { firstChild?: boolean } = {},
): number {
  const firstChild = options.firstChild ?? false;
  const [slideMs, setSlideMs] = useState(0);
  useEffect(() => {
    const line = firstChild ? ((ref.current?.firstElementChild as HTMLElement | null) ?? null) : ref.current;
    setSlideMs(startScrollIfLong(line));
    if (!line || typeof ResizeObserver === "undefined") return undefined;
    let width = line.clientWidth;
    const observer = new ResizeObserver(() => {
      // Width only: the slide itself never changes the line's box.
      if (line.clientWidth === width) return;
      width = line.clientWidth;
      setSlideMs(startScrollIfLong(line));
    });
    observer.observe(line);
    return () => observer.disconnect();
  }, [ref, message, firstChild]);
  return slideMs;
}

export function TopbarTicker() {
  // Messages come only from the market's announcement bar (admin): fixed
  // texts here could promise delivery or returns the market does not offer.
  const announcement = useAnnouncementBar();
  const messages = useMemo(
    () => announcement.items.map((item) => item.message),
    [announcement.items],
  );
  const cmsData = {
    backgroundColor: announcement.backgroundColor,
    textColor: announcement.textColor,
    rotationIntervalMs: announcement.rotationIntervalMs ?? undefined,
  };

  const [index, setIndex] = useState(0);
  const interval = Math.min(
    30000,
    Math.max(2000, cmsData.rotationIntervalMs ?? DEFAULT_INTERVAL_MS),
  );

  // Restart from the first message when the list changes size.
  const [messageCount, setMessageCount] = useState(messages.length);
  // Hidden first only when the animation features are there to show it (798).
  const motionReady = useMotionReady();
  if (messageCount !== messages.length) {
    setMessageCount(messages.length);
    setIndex(0);
  }

  // The shown message: slides when longer than its cell, and the next one waits for the slide.
  const lineRef = useRef<HTMLParagraphElement | null>(null);
  const shownMessage = messages[index];
  const scrollMs = useSlideIfLong(lineRef, shownMessage);
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    if (messages.length <= 1) {
      // One long message: slide it again after each rest, so its start comes back.
      if (!scrollMs) return undefined;
      const again = window.setInterval(
        () => startScrollIfLong(lineRef.current),
        Math.max(interval, scrollMs + AFTER_SCROLL_MS),
      );
      return () => window.clearInterval(again);
    }
    const timer = window.setTimeout(
      () => setIndex((current) => (current + 1) % messages.length),
      Math.max(interval, scrollMs + AFTER_SCROLL_MS),
    );
    return () => window.clearTimeout(timer);
  }, [scrollMs, shownMessage, messages.length, interval]);

  // No announcement for this market: keep the message cell so the market and
  // language menus stay in their place (right edge) instead of sliding into
  // the middle column (on phones too, where the message and menus share one row).
  if (!messages.length) {
    return <div className={topbarTicker} aria-hidden="true" />;
  }

  const href = resolveCmsLink(announcement.items[index]?.link ?? null);

  const style = {
    ...(cmsData.backgroundColor
      ? { backgroundColor: cmsData.backgroundColor }
      : null),
    ...(cmsData.textColor ? { color: cmsData.textColor } : null),
  } as CSSProperties;

  return (
    <div className={topbarTicker} aria-live="polite" style={style}>
      <AnimatePresence initial={false}>
        <m.p
          ref={lineRef}
          className={topbarTickerLine}
          // A line served in the default language on another language's page (no version there)
          // reads in its own direction (owner 2026-12-13).
          dir="auto"
          lang={announcement.otherLanguage ?? undefined}
          key={messages[index]}
          title={announcementPlainText(messages[index])}
          initial={motionReady ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        >
          {href ? (
            // A message with a link (e.g. a discount's top bar message) opens it.
            <CmsCtaLink href={href} className="text-inherit no-underline hover:underline">
              <span data-ticker-text><AnnouncementText message={messages[index]} /></span>
            </CmsCtaLink>
          ) : (
            // Set as the CMS formats it, bold runs included (UAE-G1304), as on Sapil.
            <span data-ticker-text><AnnouncementText message={messages[index]} /></span>
          )}
        </m.p>
      </AnimatePresence>
    </div>
  );
}
