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
 * an arrow scroll still running). Without a loop it stops at the ends.
 *
 * With a loop, quick presses add up while the strip is still moving, but at most
 * one lap of slides from the card it last settled on (`settled`), and never onto
 * the first or last drawn card: the target always has a card on each side, so it
 * can be centred. Before, presses faster than the strip moved raced it to the end
 * of the outer copy, where the cards ran off-centre and out of view, because the
 * move back to the resting copy only happens once scrolling stops.
 */
export function reelStepTarget(from: number, direction: -1 | 1, setSize: number, settled: number = from): number {
  const last = setSize * reelCopies(setSize) - 1;
  if (reelCopies(setSize) === 1) return Math.min(last, Math.max(0, from + direction));
  const lowest = Math.max(1, settled - (setSize - 1));
  const highest = Math.min(last - 1, settled + (setSize - 1));
  return Math.min(highest, Math.max(lowest, from + direction));
}

/**
 * True for the centred slide and the two beside it, in every copy: their films are the ones made
 * ready, so the loop's move between copies never shows one that is not.
 */
export function isBesideOrAt(index: number, centred: number, setSize: number): boolean {
  if (setSize <= 3) return true;
  const apart = (((index - centred) % setSize) + setSize) % setSize;
  return apart <= 1 || apart === setSize - 1;
}
