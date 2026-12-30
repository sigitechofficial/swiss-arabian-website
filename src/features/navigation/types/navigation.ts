export type NavItemType =
  | "COLLECTION"
  | "CATEGORY"
  | "PRODUCT"
  | "URL"
  | "GROUP_HEADER"
  /** A named site page (e.g. /subscriptions); the backend leaves it out while that page is off in the market. */
  | "SITE_PAGE";

/**
 * The small picture beside a link in the phone menu: the one chosen in the admin's menu editor, else the
 * backend's own pick (the first product's photo). PERCENT is the % sign, for "Sale".
 */
export type NavMenuPicture = { kind: "IMAGE"; url: string } | { kind: "PERCENT"; url: null };

export type NavItem = {
  id: string;
  label: string;
  slug: string | null;
  type: NavItemType;
  href: string | null;
  /** Picture of the linked collection (tiles such as "Shop by categories"). */
  image?: string | null;
  /** Null for a link without one; absent on older backends. */
  menuPicture?: NavMenuPicture | null;
  children?: NavItem[];
};

export type NavigationMetadata = {
  generatedAt: string;
  source: "bound_menu" | "catalog_categories";
  /** The small pictures of the phone menu did not come in time; absent when all is there. */
  photosMissing?: true;
  cmsAvailable: boolean;
  headerMenuHandle?: string | null;
  footerMenuHandle?: string | null;
  /** The market's "Shop by" menu (Sapil's chip row); absent on older backends. */
  shopByMenuHandle?: string | null;
  note?: string;
};

export type NavigationPayload = {
  context: {
    zoneId: string;
    zoneCode: string;
    [key: string]: unknown;
  };
  header: NavItem[];
  footer: NavItem[];
  /** "Shop by" menu, same item shape as `header`. Empty when the market has none;
   *  older backends omit it, which means the same. */
  shopBy?: NavItem[];
  metadata: NavigationMetadata;
};
