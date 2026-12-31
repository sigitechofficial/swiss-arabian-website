import type { D2Section } from "../sitePageSections";

/** The sections the compact form pages draw small themselves; any other one staff add keeps its own look. */
const SMALL = ["FACT_CARDS", "STEPS", "LINK_CARDS"] as const;
export type SmallSection = Extract<D2Section, { type: (typeof SMALL)[number] }>;
export const isSmallSection = (section: D2Section): section is SmallSection =>
  (SMALL as readonly string[]).includes(section.type);
