/**
 * Whether a wheel turn over `target` scrolls something inside `panel` (an element between the
 * two that can still move that way). When nothing can, the turn must stop at the panel, or the
 * page behind scrolls instead (QA-46: over the chat's header, input, or past the list's end).
 */
export function wheelScrollsInside(panel: HTMLElement, target: EventTarget | null, deltaY: number): boolean {
  if (deltaY === 0) return true;
  let node = target instanceof Element ? target : null;
  while (node && node !== panel && panel.contains(node)) {
    if (node instanceof HTMLElement) {
      const { overflowY } = getComputedStyle(node);
      const scrollable = (overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight;
      if (scrollable) {
        const atTop = node.scrollTop <= 0;
        const atEnd = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
        if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atEnd)) return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

/** Keeps wheel scrolling over a floating panel inside it. Returns the clean-up. */
export function containWheel(panel: HTMLElement): () => void {
  const onWheel = (event: WheelEvent) => {
    if (event.ctrlKey) return; // pinch-zoom
    if (!wheelScrollsInside(panel, event.target, event.deltaY)) event.preventDefault();
  };
  panel.addEventListener("wheel", onWheel, { passive: false });
  return () => panel.removeEventListener("wheel", onWheel);
}
