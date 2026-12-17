/**
 * The home page's scroll reveal, as in the design: a heading or card rises 22px and fades in over
 * 0.7s the first time it scrolls into view, cards one after another (70ms apart, four at a time).
 *
 * Put `ref={revealOnScroll}` on a section and mark what moves inside it:
 *  - `data-reveal` the element itself (a heading);
 *  - `data-reveal="items"` each child when it comes into view (a grid);
 *  - `data-reveal="row"` every child once the row is in view (a swipe row: cards off to the side
 *    never count as in view on their own).
 *
 * Server HTML is never hidden (UAE-G376): only what is still below the fold when the section mounts
 * waits, out of sight; what the shopper already sees stays put. Nothing moves with reduced motion.
 * The movement is a one-off animation, not a class, so cards keep their own hover transitions.
 */
const RISE: Keyframe[] = [
  { opacity: 0, transform: "translateY(22px)" },
  { opacity: 1, transform: "none" },
];
const DURATION_MS = 700;
const STEP_MS = 70;
const EASE = "cubic-bezier(0.22, 0.61, 0.36, 1)";
/** globals.css hides an element while it carries this. */
const WAITING = "data-reveal-waiting";

function childElements(node: HTMLElement): HTMLElement[] {
  return Array.from(node.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
}

export function revealOnScroll(section: HTMLElement | null): (() => void) | undefined {
  if (!section || typeof IntersectionObserver === "undefined") return undefined;
  if (typeof section.animate !== "function") return undefined;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;

  /** What is watched → what then moves, each with its place in the stagger. */
  const moves = new Map<Element, Array<{ element: HTMLElement; step: number }>>();
  for (const marked of section.querySelectorAll<HTMLElement>("[data-reveal]")) {
    const kind = marked.dataset.reveal;
    const children = childElements(marked).map((element, index) => ({ element, step: index % 4 }));
    if (kind === "items") children.forEach((child) => moves.set(child.element, [child]));
    else if (kind === "row") moves.set(marked, children);
    else moves.set(marked, [{ element: marked, step: 0 }]);
  }
  for (const watched of [...moves.keys()]) {
    if (watched.getBoundingClientRect().top < window.innerHeight) moves.delete(watched);
  }
  if (!moves.size) return undefined;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        for (const { element, step } of moves.get(entry.target) ?? []) {
          element.removeAttribute(WAITING);
          element.animate(RISE, { duration: DURATION_MS, delay: step * STEP_MS, easing: EASE, fill: "backwards" });
        }
        moves.delete(entry.target);
      }
    },
    { threshold: 0.1, rootMargin: "0px 0px -6% 0px" },
  );
  for (const [watched, moving] of moves) {
    moving.forEach(({ element }) => element.setAttribute(WAITING, ""));
    observer.observe(watched);
  }
  return () => {
    observer.disconnect();
    for (const moving of moves.values()) moving.forEach(({ element }) => element.removeAttribute(WAITING));
  };
}
