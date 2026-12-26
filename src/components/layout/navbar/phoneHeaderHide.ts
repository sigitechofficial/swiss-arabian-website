/**
 * When a phone's header slides away as a whole (owner, 2026-12-26): going down the page hides it,
 * a small move back up shows it. Pure, so every rule is tested; useNavbarChrome feeds it.
 */
export type PhoneHeader = {
  hidden: boolean;
  /** Where the finger's present way (up or down) started: the travel is counted from here. */
  turn: number;
  /** The visual viewport's place in the page's own, last time. */
  offsetTop: number;
};

export type PhoneScroll = {
  /** The page's scroll position, without the rubber band past either end. */
  y: number;
  headerHeight: number;
  offsetTop: number;
  scale: number;
  /** The shopper is scrolling: not an anchor link, a filter change or a restored position. */
  byShopper: boolean;
  /** A menu, a sheet or the search is open, or keyboard focus is in the header. */
  keepShown: boolean;
};

/** Enough to be a scroll and not a resting finger; less on the way up, so the header is at hand. */
const HIDE_AFTER = 24;
const SHOW_AFTER = 10;

export const phoneHeaderAtStart = (y: number): PhoneHeader => ({ hidden: false, turn: y, offsetTop: 0 });

export function nextPhoneHeader(now: PhoneHeader, scroll: PhoneScroll): PhoneHeader {
  const { y, offsetTop } = scroll;
  // Its place at the top of the page is never left empty.
  if (scroll.keepShown || y <= scroll.headerHeight) return { hidden: false, turn: y, offsetTop };
  // Not a scroll of the page: code moved it, the screen moved inside it (iPhone Safari, or a pinch).
  if (!scroll.byShopper || offsetTop !== now.offsetTop || scroll.scale > 1.01) {
    return { hidden: now.hidden, turn: y, offsetTop };
  }
  const turn = now.hidden ? Math.max(now.turn, y) : Math.min(now.turn, y);
  if (now.hidden && turn - y >= SHOW_AFTER) return { hidden: false, turn: y, offsetTop };
  if (!now.hidden && y - turn >= HIDE_AFTER) return { hidden: true, turn: y, offsetTop };
  return { hidden: now.hidden, turn, offsetTop };
}

/** Scroll events come closer together than this while a scroll, or its run-out, lasts. */
const SCROLL_ENDS_AFTER_MS = 160;
const SCROLL_KEYS = /^(Arrow(Down|Up)|Page(Down|Up)|Home|End| )$/;

/**
 * Whether the scroll under way was started by the shopper: a swipe with its run-out, a wheel or a
 * scroll key. A tap ends it, so the jump it may start is not taken for one. `byPointer`: a swipe or a
 * wheel, not a key.
 */
export function watchShopperScroll(): { active: () => boolean; byPointer: () => boolean; stop: () => void } {
  let active: "pointer" | "key" | null = null;
  let timer = 0;
  const end = () => {
    window.clearTimeout(timer);
    active = null;
  };
  const extend = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(end, SCROLL_ENDS_AFTER_MS);
  };
  const onPointer = () => {
    active = "pointer";
    extend();
  };
  const onScroll = () => {
    if (active) extend();
  };
  const onKey = (event: KeyboardEvent) => {
    if (!SCROLL_KEYS.test(event.key)) return;
    active = "key";
    extend();
  };
  const passive = { passive: true, capture: true } as const;
  window.addEventListener("touchmove", onPointer, passive);
  window.addEventListener("wheel", onPointer, passive);
  window.addEventListener("keydown", onKey, passive);
  window.addEventListener("click", end, passive);
  window.addEventListener("scroll", onScroll, { passive: true });
  return {
    active: () => active !== null,
    byPointer: () => active === "pointer",
    stop: () => {
      end();
      window.removeEventListener("touchmove", onPointer, passive);
      window.removeEventListener("wheel", onPointer, passive);
      window.removeEventListener("keydown", onKey, passive);
      window.removeEventListener("click", end, passive);
      window.removeEventListener("scroll", onScroll);
    },
  };
}
