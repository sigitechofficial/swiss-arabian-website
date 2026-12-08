"use client";

import { useEffect, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from "react";

/** Below the `sm` breakpoint the chat covers the page: it is a modal there (UAE-G249). */
const SMALL_SCREEN = "(max-width: 639.98px)";

/** True while the screen is narrow enough for the chat to cover the page. */
export function useSmallScreen(): boolean {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.(SMALL_SCREEN);
    if (!query) return;
    const update = () => setSmall(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return small;
}

/**
 * While `active`: the rest of the page is inert (not focusable, not read by screen readers) and does
 * not scroll under the chat. Every sibling of the panel and of each of its ancestors up to the body
 * is made inert; what was inert before stays so after.
 */
export function useModalPage(panel: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const element = panel.current;
    if (!active || !element) return;
    const made: Element[] = [];
    for (let node: Element | null = element; node && node !== document.body; node = node.parentElement) {
      const parent: HTMLElement | null = node.parentElement;
      if (!parent) break;
      for (const sibling of Array.from(parent.children)) {
        if (sibling === node || sibling.hasAttribute("inert")) continue;
        sibling.setAttribute("inert", "");
        made.push(sibling);
      }
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      for (const sibling of made) sibling.removeAttribute("inert");
      document.body.style.overflow = overflow;
    };
  }, [panel, active]);
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keys on the panel: Escape closes it (only when the focus is in the chat, never for an Escape pressed
 * elsewhere on the page), and, while it is a modal, Tab and Shift+Tab stay inside it.
 */
export function panelKeyHandler(options: { close: () => void; trapFocus: boolean }) {
  return (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      options.close();
      return;
    }
    if (event.key !== "Tab" || !options.trapFocus) return;
    const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !event.currentTarget.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };
}
