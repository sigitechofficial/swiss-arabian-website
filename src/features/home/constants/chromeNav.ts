
import type { NavMenuPicture } from "@/features/navigation/types/navigation";

/** `picture`: the small picture beside the link in the phone menu. */
export type ChromeLink = { label: string; href: string; picture?: NavMenuPicture };

export type ChromeMega = {
  id: string;
  label: string;
  href: string;
  /** A heading may itself be a link (e.g. HAIR MIST above its products). */
  groups: Array<{ heading: string; href?: string; links: ChromeLink[] }>;
  promo?: { image: string; copy: string; cta: string; href: string; cover?: boolean };
  /** Picture of the linked collection, for image tiles (not shown in the menu). */
  image?: string;
  picture?: NavMenuPicture;
};

export type ChromeNavItem =
  | { type: "link"; label: string; href: string; accent?: boolean; image?: string; picture?: NavMenuPicture }
  | ({ type: "mega" } & ChromeMega);
