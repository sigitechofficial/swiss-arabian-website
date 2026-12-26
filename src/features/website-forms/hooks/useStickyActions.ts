import { useEffect, type RefObject } from "react";
import { setPinnedBottomBarHeight } from "@/lib/layout/bottomBar";

/**
 * Reports the form's buttons as the page's bottom bar while they stick to the bottom of the screen,
 * so the chat button sits above them. They count while the form reaches the last strip of the screen,
 * the chat button's place.
 */
export function useStickyActions(form: RefObject<HTMLElement | null>, bar: RefObject<HTMLElement | null>, shown: boolean) {
  useEffect(() => {
    const target = form.current;
    if (!shown || !target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setPinnedBottomBarHeight(entry?.isIntersecting ? (bar.current?.offsetHeight ?? 0) : 0),
      { rootMargin: "-95% 0px 0px 0px" },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      setPinnedBottomBarHeight(0);
    };
  }, [form, bar, shown]);
}
