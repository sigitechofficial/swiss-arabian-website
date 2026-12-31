import { useLayoutEffect, useRef, type FocusEvent, type PointerEvent } from "react";

/** Not the place on the screen: the page may scroll to the next field in between, which must stand. */
const placeOnPage = (element: Element) => element.getBoundingClientRect().top + window.scrollY;

/** A press this shortly before a field was left is what left it. */
const PRESS_MS = 600;

/**
 * Leaving a field can put a message under it, which pushes down whatever the person goes to next: the
 * field they start typing in, or the button they are pressing (the press then missed it). The page
 * scrolls by the same amount instead, so that thing stays where it was. Put `handlers` on the form.
 */
export function useSteadyPage() {
  const pressed = useRef<{ element: Element; at: number } | null>(null);
  const held = useRef<{ element: Element; top: number } | null>(null);
  useLayoutEffect(() => {
    const now = held.current;
    held.current = null;
    if (!now?.element.isConnected) return;
    const moved = placeOnPage(now.element) - now.top;
    if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: "instant" });
  });
  return {
    onPointerDownCapture: (event: PointerEvent) => {
      pressed.current = { element: event.target as Element, at: event.timeStamp };
    },
    onBlurCapture: (event: FocusEvent) => {
      const press = pressed.current;
      const element =
        press && event.timeStamp - press.at < PRESS_MS ? press.element : (event.relatedTarget as Element | null);
      if (!element) return;
      held.current = { element, top: placeOnPage(element) };
      // React draws the message before this runs; without one there is nothing to hold.
      window.setTimeout(() => {
        held.current = null;
      });
    },
  };
}
