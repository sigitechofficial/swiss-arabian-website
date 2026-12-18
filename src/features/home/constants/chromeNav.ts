
export type ChromeLink = { label: string; href: string };

export type ChromeMega = {
  id: string;
  label: string;
  href: string;
  /** A heading may itself be a link (e.g. HAIR MIST above its products). */
  groups: Array<{ heading: string; href?: string; links: ChromeLink[] }>;
  promo?: { image: string; copy: string; cta: string; href: string; cover?: boolean };
  /** Picture of the linked collection, for image tiles (not shown in the menu). */
  image?: string;
};

export type ChromeNavItem =
  | { type: "link"; label: string; href: string; accent?: boolean; image?: string }
  | ({ type: "mega" } & ChromeMega);
