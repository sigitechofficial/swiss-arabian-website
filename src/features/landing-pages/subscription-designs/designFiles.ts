/**
 * The seven subscription page prototypes and the page to compare them (`prototypes/subscriptions`), for the
 * Swiss Arabian team to choose from (owner, 2026-12-28). Remove the folder, this one, the route
 * (`src/app/api/subscription-designs`) and the footer link once a design is chosen.
 */
export const SUBSCRIPTION_DESIGNS_PATH = "/api/subscription-designs/all.html";

/** Only these names are ever read from disk. */
const DESIGN_FILES: ReadonlySet<string> = new Set([
  "all.html",
  ...["a", "b", "c", "d", "e", "f", "g"].map((letter) => `concept-${letter}.html`),
]);

export function isDesignFile(name: string): boolean {
  return DESIGN_FILES.has(name);
}
