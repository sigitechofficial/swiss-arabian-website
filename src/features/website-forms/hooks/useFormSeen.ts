import { useEffect, type RefObject } from "react";
import { countFormView } from "../api/websiteForm.service";

/** Forms of this tab already counted: one look is one view, whatever comes and goes on the page. */
const counted = new Set<string>();

/**
 * Counts the form as seen once a part of it is on the screen: once a visit to the page (a reload counts
 * again). Only that it was seen, with nothing about who.
 */
export function useFormSeen(panel: RefObject<HTMLElement | null>, key: string, zoneCode: string, open: boolean) {
  useEffect(() => {
    const element = panel.current;
    const name = `${zoneCode}:${key}`;
    if (!element || !open || counted.has(name) || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (counted.has(name)) return;
      counted.add(name);
      countFormView(key, zoneCode);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [panel, key, zoneCode, open]);
}
