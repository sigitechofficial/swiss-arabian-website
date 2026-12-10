/**
 * Index maths for the Watch & Shop reel's endless loop (UAE C79).
 *
 * The reel draws its slides three times: [copy 0][copy 1][copy 2]. The shopper
 * always rests on copy 1; copies 0 and 2 are the cards that peek in at the
 * edges and the room an arrow or a swipe scrolls into. Only once scrolling has
 * settled does the reel move back to the same card in copy 1, instantly and
 * without a visible change. Doing that jump while a smooth scroll was still
 * running is what cancelled the arrows' scroll and sent the strip to the wrong
 * place before.
 */

/** How many copies of the slides the reel draws (1 when there is nothing to loop). */
export function reelCopies(setSize: number): number {
  return setSize > 1 ? 3 : 1;
}

/** The card the reel starts on: the middle slide of the middle copy. */
export function reelStartIndex(setSize: number): number {
  const middle = Math.max(0, Math.floor((setSize - 1) / 2));
  return setSize > 1 ? setSize + middle : middle;
}

/** True when `index` is a card of the copy the shopper rests on (always true without a loop). */
export function isRestingCopy(index: number, setSize: number): boolean {
  if (setSize <= 1) return true;
  return index >= setSize && index < setSize * 2;
}

/** The same slide in the resting copy, for the instant jump after scrolling has settled. */
export function recentreIndex(index: number, setSize: number): number {
  if (setSize <= 1) return index;
  const slide = ((index % setSize) + setSize) % setSize;
  return setSize + slide;
}

/**
 * The card an arrow scrolls to from `from` (the settled card, or the target of
 * an arrow scroll still running). It never leaves the drawn cards, so a scroll
 * always has somewhere to go; without a loop it stops at the ends.
 */
export function reelStepTarget(from: number, direction: -1 | 1, setSize: number): number {
  const last = setSize * reelCopies(setSize) - 1;
  return Math.min(last, Math.max(0, from + direction));
}
