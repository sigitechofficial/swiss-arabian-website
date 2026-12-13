/**
 * A homepage section's heading as the admin names its fields (D114), the same meaning on both
 * brands: `title` is the field the admin calls "Heading" (the section's main heading; Sapil reads
 * it the same way), `heading` the older field the admin shows as the small label above, kept as a
 * fallback for sections saved before the heading group existed. Undefined: nothing written, and the
 * section uses its own title in the page's language (never an English placeholder).
 */
export function cmsSectionHeading(data: Record<string, unknown>): string | undefined {
  for (const key of ["title", "heading"] as const) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}
