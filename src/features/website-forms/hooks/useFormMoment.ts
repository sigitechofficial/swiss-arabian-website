import { useCallback, useSyncExternalStore } from "react";
import type { FormAvailability } from "../types";

export type FormMoment = "open" | "soon" | "closed";

/** The longest a browser waits in one go; it then looks again. */
const LONGEST_WAIT = 2_000_000_000;

export function momentOf(availability: FormAvailability, now: number): FormMoment {
  const { opensAt, closesAt, full } = availability;
  if (closesAt && now >= Date.parse(closesAt)) return "closed";
  if (opensAt && now < Date.parse(opensAt)) return "soon";
  return full ? "closed" : "open";
}

/**
 * Whether the form can be sent now, and again at the moment it opens or closes while the page is open.
 * Null until the browser has looked: the page may have been made long before (it is cached).
 */
export function useFormMoment(availability: FormAvailability | null | undefined): FormMoment | null {
  const subscribe = useCallback(
    (tell: () => void) => {
      let timer: number | undefined;
      const wait = () => {
        const now = Date.now();
        const next = [availability?.opensAt, availability?.closesAt]
          .map((at) => (at ? Date.parse(at) - now : 0))
          .filter((left) => left > 0);
        if (!next.length) return;
        timer = window.setTimeout(() => {
          tell();
          wait();
        }, Math.min(...next, LONGEST_WAIT));
      };
      wait();
      return () => window.clearTimeout(timer);
    },
    [availability],
  );
  return useSyncExternalStore<FormMoment | null>(
    subscribe,
    () => (availability ? momentOf(availability, Date.now()) : "open"),
    () => (availability ? null : "open"),
  );
}
