import { useEffect, useState, type RefObject } from "react";

/** Whether the element, stuck at its own `top`, fits on the screen: a taller one must scroll with the page. */
export function useFitsScreen(ref: RefObject<HTMLElement | null>): boolean {
  const [fits, setFits] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const top = Number.parseFloat(getComputedStyle(element).top) || 0;
      setFits(element.offsetHeight + top <= window.innerHeight);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ref]);
  return fits;
}

/** The corner the chat button takes: its 56px, its distance from the edges and a little air. */
const CHAT_CORNER_PX = 84;

/**
 * Whether the form lies under the corner of the screen where the chat button floats. The page then hides
 * the button (design2.css), so it never covers a field or Send; past the form it is back.
 */
export function useUnderChat(ref: RefObject<HTMLElement | null>): boolean {
  const [under, setUnder] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      const { clientWidth, clientHeight } = document.documentElement;
      const beside =
        document.documentElement.dir === "rtl" ? box.left >= CHAT_CORNER_PX : box.right <= clientWidth - CHAT_CORNER_PX;
      setUnder(!beside && box.top < clientHeight && box.bottom > clientHeight - CHAT_CORNER_PX);
    };
    const later = () => {
      frame ||= requestAnimationFrame(measure);
    };
    later();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(later);
    observer?.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
      observer?.disconnect();
    };
  }, [ref]);
  return under;
}
