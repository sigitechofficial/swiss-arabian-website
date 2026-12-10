"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Gives up if a page never arrives (offline, an error page that keeps the address). */
const GIVE_UP_MS = 15_000;

/** True for a plain tap on a link to another page of this site (not a new tab, a download or an anchor). */
export function startsPageChange(event: MouseEvent, here: Location): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(link instanceof HTMLAnchorElement)) return false;
  if (link.target && link.target !== "_self") return false;
  if (link.hasAttribute("download")) return false;
  let next: URL;
  try {
    next = new URL(link.href, here.href);
  } catch {
    return false;
  }
  if (next.origin !== here.origin) return false;
  // Same page with another query or anchor: it updates in place, no wait to show.
  return next.pathname !== here.pathname;
}

/**
 * A thin bar at the top of the screen from the moment a link to another page is tapped until that
 * page arrives (UAE-G850: taps gave no sign of life for 2 to 4 seconds). It does not stream the page:
 * a loading.tsx boundary did, and a streamed page cannot answer 404 or 301 (Next's loading.md).
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const [state, setState] = useState<{ startedAt: number } | null>(null);
  // A new address (the page arrived, or Back / Forward): nothing is pending any more. Adjusted
  // during render, React's pattern for state that follows a value.
  const [shownPath, setShownPath] = useState(pathname);
  if (shownPath !== pathname) {
    setShownPath(pathname);
    if (state) setState(null);
  }

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (startsPageChange(event, window.location)) setState({ startedAt: Date.now() });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (!state) return;
    const id = window.setTimeout(() => setState(null), GIVE_UP_MS);
    return () => window.clearTimeout(id);
  }, [state]);

  if (!state) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[2000] h-[3px] overflow-hidden" aria-hidden="true" data-navigation-progress>
      <div className="h-full w-full origin-[0_50%] animate-[nav-progress_8s_cubic-bezier(0.1,0.7,0.2,1)_forwards] bg-brand-accent rtl:origin-[100%_50%] motion-reduce:animate-none motion-reduce:opacity-70" />
    </div>
  );
}
