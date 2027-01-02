/**
 * Which design a collection or product page opens in (owner 2027-01-02, as Shopify's theme templates): the
 * record's own template from the admin leads; without one ("Default") the market's choice under Website → Page
 * designs applies. Design numbers as pageDesign() returns them (1 or 2).
 */

/** The collection's design: 1 (listing), 2 (v2 story) or "society" (The Scent Society's own page). */
export function collectionDesign(input: {
  template: string | null | undefined;
  marketDesign: number;
  isSociety: boolean;
}): 1 | 2 | "society" {
  const { template, marketDesign, isSociety } = input;
  const design = template === "design-1" ? 1 : template === "design-2" || template === "scent-society" ? 2 : marketDesign;
  if (design !== 2) return 1;
  // The Scent Society's page is drawn for that collection's own bottles and pictures: only it can open there, and
  // it opens in the v2 story when its template says Design 2.
  return isSociety && template !== "design-2" ? "society" : 2;
}

/** The product's design: 1 or 2. */
export function productDesign(template: string | null | undefined, marketDesign: number): 1 | 2 {
  if (template === "design-1") return 1;
  if (template === "design-2") return 2;
  return marketDesign === 2 ? 2 : 1;
}
