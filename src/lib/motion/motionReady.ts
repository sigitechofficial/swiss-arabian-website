"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the animation features (src/lib/motion/features.ts) have arrived. They load after the page
 * (UAE-G377), so an animated element can be drawn before them, and may never get them (blocked, lost
 * connection). Content may start hidden only when they are there to show it: with `useMotionReady()`
 * false, pass `initial={false}`, and the element is drawn as it ends up.
 */
let ready = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The site's loader for `<LazyMotion features>`: loads the features, then says that they are there. */
export async function loadMotionFeatures() {
  const { default: features } = await import("./features");
  ready = true;
  // After LazyMotion has taken them over: it waits for this same promise.
  setTimeout(() => listeners.forEach((listener) => listener()));
  return features;
}

/** False on the server, during hydration, and until the animation features have arrived. */
export function useMotionReady(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => ready,
    () => false,
  );
}
