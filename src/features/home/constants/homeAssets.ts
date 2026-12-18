/** The mobile menu's shape (built from the market's navigation, `useNavigation`). */
export type MobileNavLink = { label: string; href: string };
export type MobileNavGroup = {
  label: string;
  href?: string;
  children: Array<MobileNavLink | { label: string; kind: "heading" }>;
};
export type MobileNavItem =
  | ({ type: "link" } & MobileNavLink)
  | ({ type: "group" } & MobileNavGroup);
