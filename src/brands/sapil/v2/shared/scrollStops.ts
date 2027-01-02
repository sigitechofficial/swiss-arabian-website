import type Lenis from "lenis";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Snap and hold for the Sapil v2 scroll pages (owner 2027-01-02: "it scrolls too quickly, people skip sections").
 * A page gives its stops (scroll positions where a bottle, a person or a section sits still and readable):
 *  - scrolling past a stop lands on it and holds until the wheel's own momentum has ended (a trackpad keeps sending
 *    wheel events after the fingers lift), so one flick moves one stop;
 *  - a scroll that ends close to a stop settles on it.
 * Long scrolls still move freely between stops; the page's own links (rails, dots, pills) jump as before.
 * Wheel screens only: touch screens keep the phone's own scrolling (the page adds CSS snapping where it fits).
 * The Scent Society's 3D scene has the same behaviour in its own script (societyScene.js).
 */
export function attachScrollStops(
  lenis: Lenis,
  getStops: () => number[],
  {
    pause = 500,
    snapWithin = 0.35,
    key,
  }: {
    pause?: number;
    snapWithin?: number;
    /** When this value changes the stops are worked out again (the landing: the header hiding or showing). */
    key?: () => unknown;
  } = {},
): () => void {
  if (!matchMedia("(hover: hover)").matches) return () => {};
  let cache: number[] | null = null;
  let cacheKey: unknown = key?.();
  const stops = () => {
    const k = key?.();
    if (k !== cacheKey) {
      cacheKey = k;
      cache = null;
    }
    return (cache ??= [...new Set(getStops().map(Math.round))].sort((a, b) => a - b));
  };
  const onRefresh = () => {
    cache = null;
  };
  ScrollTrigger.addEventListener("refresh", onRefresh);
  let lastWheel = 0;
  let holding = false;
  let lastY = lenis.scroll;
  let idle: ReturnType<typeof setTimeout> | undefined;
  let wait: ReturnType<typeof setTimeout> | undefined;
  let guard: ReturnType<typeof setTimeout> | undefined;
  // Set while the page rests on a stop (after its glide): a fresh scroll then ends the rest.
  let restingSince = 0;
  // A fresh scroll made while the page glides to a stop: carried out the moment the glide ends, so no scroll is
  // lost (owner 2027-01-02: "why do I have to scroll 3 times to go to the next").
  let queued = 0;
  const onWheel = (e: WheelEvent) => {
    const now = performance.now();
    const gap = now - lastWheel;
    lastWheel = now;
    // Only a new scroll counts (after a quiet gap), not the trackpad's momentum of the one that started the glide.
    if (!holding || gap <= 250) return;
    const dir = Math.sign(e.deltaY || 1);
    if (!restingSince) {
      queued = dir;
      return;
    }
    // During the rest a new scroll moves on at once: the rest is a pause, never a wall (one scroll = one step).
    if (now - restingSince > 120) {
      clearTimeout(wait);
      release();
      step(dir);
    }
  };
  // Where the page last came to rest on a stop: a scroll that ends between two stops goes on in its own direction.
  let restY = lenis.scroll;
  const release = () => {
    clearTimeout(guard);
    queued = 0;
    restingSince = 0;
    lenis.start();
    holding = false;
    lastY = lenis.scroll;
    restY = lenis.scroll;
  };
  const holdAt = (y: number, hold: number) => {
    holding = true;
    clearTimeout(idle);
    clearTimeout(guard);
    // Never stuck: whatever happens to the glide, the page is free again in 2.5s.
    guard = setTimeout(release, 2500);
    // A long way (the hero's shelves flying apart) glides slower, so its effect is seen, as in the design.
    const far = Math.abs(y - lenis.scroll) / innerHeight;
    lenis.scrollTo(y, {
      duration: Math.min(1.2, Math.max(0.8, far * 0.75)),
      easing: (t: number) => 1 - Math.pow(1 - t, 4),
      lock: true,
      force: true,
      onComplete: () => {
        if (queued) {
          const dir = queued;
          queued = 0;
          release();
          return step(dir);
        }
        if (!hold) return release();
        lenis.stop();
        const t0 = performance.now();
        restingSince = t0;
        const go = () => {
          const n = performance.now();
          if (n - t0 < 1800 && n - lastWheel < 180) {
            wait = setTimeout(go, 60);
            return;
          }
          release();
        };
        wait = setTimeout(go, hold);
      },
    });
  };
  // One step in a direction from where the page rests: the next stop that way, when it is near enough to be this
  // section's own next step (a long way to the next stop scrolls freely, as the wheel does).
  function step(dir: number) {
    const at = lenis.scroll;
    const all = stops();
    const next = dir > 0 ? all.find((y) => y > at + 3) : [...all].reverse().find((y) => y < at - 3);
    if (next !== undefined && Math.abs(next - at) < innerHeight * 2.5) holdAt(next, pause);
    else lenis.scrollTo(at + dir * 40, { duration: 0.2 });
  }
  const onScroll = ({ scroll: y }: { scroll: number }) => {
    if (holding) {
      lastY = y;
      return;
    }
    // Only the shopper's own scrolling snaps: the page's glides (the side dots, "Top", a link to a section) pass
    // through untouched (owner 2027-01-02: the dots had stopped at the first stop on the way).
    if (performance.now() - lastWheel > 1200) {
      lastY = y;
      restY = y;
      return;
    }
    const all = stops();
    const dir = Math.sign(y - lastY);
    // A jump (a rail, a dot, back to top) is not stopped on the way.
    if (Math.abs(y - lastY) < innerHeight * 1.5) {
      const crossed = (dir < 0 ? [...all].reverse() : all).find(
        (s) => (dir > 0 && lastY < s - 3 && y >= s - 3) || (dir < 0 && lastY > s + 3 && y <= s + 3),
      );
      if (crossed !== undefined) {
        lastY = y;
        holdAt(crossed, pause);
        return;
      }
    }
    lastY = y;
    // The decision is made just after the wheel stops, not after the smooth scroll has drifted to rest (that
    // drift took over a second, so the next notch arrived mid-glide and was lost: owner 2027-01-02).
    if (performance.now() - lastWheel > 200) return;
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (holding) return;
      const cy = lenis.scroll;
      const all2 = stops();
      const near = all2.reduce<number | null>((b, s) => (b === null || Math.abs(s - cy) < Math.abs(b - cy) ? s : b), null);
      // One wheel notch moves far less than a step (a launch is 75% of a screen): a scroll that ends between two
      // stops goes on to the next stop in its direction instead of falling back to the one it left (owner
      // 2027-01-02: "why three scrolls for the product to change"). A nudge under 24px settles back.
      const moved = cy - restY;
      if (Math.abs(moved) > 24 && Math.abs(moved) < innerHeight * 1.5) {
        const next = moved > 0 ? all2.find((s) => s > restY + 3) : [...all2].reverse().find((s) => s < restY - 3);
        if (next !== undefined && Math.abs(next - cy) > 3 && Math.abs(next - cy) < innerHeight * 2.5) return holdAt(next, pause);
        // Past the last stop (or before the first), or the next is far: the page scrolls freely (the footer stays
        // reachable), never pulled back.
        restY = cy;
        return;
      }
      if (near !== null && Math.abs(near - cy) > 3 && Math.abs(near - cy) < innerHeight * snapWithin) holdAt(near, 0);
      else restY = cy;
    }, 180);
  };
  window.addEventListener("wheel", onWheel, { passive: true });
  // Keyboard scrolling (arrows, space, page keys) counts as the shopper's own scrolling too.
  const onKey = (e: KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(e.key)) lastWheel = performance.now();
  };
  window.addEventListener("keydown", onKey);
  const off = lenis.on("scroll", onScroll);
  return () => {
    clearTimeout(idle);
    clearTimeout(wait);
    clearTimeout(guard);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("keydown", onKey);
    ScrollTrigger.removeEventListener("refresh", onRefresh);
    off();
  };
}
