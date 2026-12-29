import { useMemo } from "react";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useQuery, type Query } from "@tanstack/react-query";
import { useUiStore } from "@/stores/useUiStore";
import type { MobileNavItem, MobileNavLink } from "@/features/home/constants/homeAssets";
import type { ChromeNavItem } from "@/features/home/constants/chromeNav";
import { fetchNavigation } from "../api/navigation.service";
import { useServerNavigation } from "../NavigationProvider";
import { apiNavToChromeNav } from "../utils/toChromeNav";
import { withDirectNavHrefs } from "../utils/directNavHrefs";
import { withoutDisabledSections } from "../utils/brandSections";
import type { NavItem, NavigationPayload } from "../types/navigation";

type MobileNavHeading = { label: string; kind: "heading" };

function flattenNavChildren(
  children: NavItem[],
): Array<MobileNavLink | MobileNavHeading> {
  const result: Array<MobileNavLink | MobileNavHeading> = [];

  for (const child of children) {
    if (child.type === "GROUP_HEADER") {
      result.push({ label: child.label, kind: "heading" });
      for (const grandchild of child.children ?? []) {
        if (grandchild.href) {
          result.push({ label: grandchild.label, href: grandchild.href });
        }
      }
    } else if (child.href) {
      result.push({ label: child.label, href: child.href });
    }
  }

  return result;
}

export function apiNavToMobileNav(items: NavItem[]): MobileNavItem[] {
  const result: MobileNavItem[] = [];

  for (const item of items) {
    if (item.type === "GROUP_HEADER") continue;

    if (item.children?.length) {
      result.push({
        type: "group",
        label: item.label,
        href: item.href ?? undefined,
        children: flattenNavChildren(item.children),
      });
    } else if (item.href) {
      result.push({ type: "link", label: item.label, href: item.href });
    }
  }

  return result;
}

type UseNavigationReturn = {
  /** Drawer/mobile shape. */
  headerItems: MobileNavItem[];
  /** Desktop chrome shape, incl. mega panels. Empty until loaded — callers
   *  fall back to the static menu so the header never renders bare. */
  chromeItems: ChromeNavItem[];
  footerItems: NavItem[];
  /** The header menu as the API sends it (with direct links), for brand chromes. */
  headerNav: NavItem[];
  /** The market's "Shop by" menu (direct links, switched-off sections removed);
   *  empty when the market has none or the backend doesn't send it. */
  shopByNav: NavItem[];
  isLoading: boolean;
  isCatalogFallback: boolean;
};

/** The payload's "Shop by" menu, prepared like the header and footer (direct
 *  hrefs, no links into switched-off sections). Missing or malformed → empty. */
export function shopByNavFrom(data: Pick<NavigationPayload, "shopBy"> | null | undefined): NavItem[] {
  const items = data?.shopBy;
  if (!Array.isArray(items) || !items.length) return [];
  return withoutDisabledSections(withDirectNavHrefs(items));
}

/**
 * The page is kept for minutes with its menu in it. A menu whose pictures did not come in time is asked for again when the page opens
 * (656): once, whatever the answer is, or a slow server would get twice the load just when it is slow.
 */
const ASK_ONCE_MORE = {
  initialDataUpdatedAt: 0,
  retry: false,
  refetchOnMount: (query: Query<NavigationPayload>) => query.state.errorUpdateCount === 0,
};

export function useNavigation(zoneCode?: string | null): UseNavigationReturn {
  // The server layout's menus (UAE-G375). Until the browser knows the shopper's market (the first
  // render, and the server HTML), the page's own market is the server's: the page tree is per market.
  const server = useServerNavigation();
  const zone = zoneCode?.trim() || server?.zoneCode || "";
  const salesChannelCode = useUiStore((s) =>
    s.catalogContext?.zoneCode === zone ? s.catalogContext.salesChannelCode : "",
  );
  // The menu is translated, so a language change is a different menu.
  const language = useShopLocale();
  // The server layout's menus for this market and language: in the first HTML.
  const fromServer = server && server.zoneCode === zone && server.language === language ? server.payload : undefined;
  const zoneQuery = useQuery({
    queryKey: ["storefront", "navigation", zone, salesChannelCode ?? "", language],
    queryFn: () => fetchNavigation(zone),
    enabled: Boolean(zone),
    initialData: fromServer,
    ...(fromServer?.metadata.photosMissing ? ASK_ONCE_MORE : {}),
    placeholderData: (previous, previousQuery) => {
      const key = previousQuery?.queryKey ?? [];
      if (!zone || !key.includes(zone)) return undefined;
      return previous;
    },
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const data = zoneQuery.data;
  const isLoading = !zone || zoneQuery.isLoading;
  // Links into sections the brand has switched off are never shown (brand features).
  const header = useMemo(
    () => (data ? withoutDisabledSections(withDirectNavHrefs(data.header)) : []),
    [data],
  );
  const footer = useMemo(
    () => (data ? withoutDisabledSections(withDirectNavHrefs(data.footer)) : []),
    [data],
  );

  const shopBy = useMemo(() => shopByNavFrom(data), [data]);

  return {
    headerItems: apiNavToMobileNav(header),
    chromeItems: apiNavToChromeNav(header),
    footerItems: footer,
    headerNav: header,
    shopByNav: shopBy,
    isLoading,
    isCatalogFallback: data?.metadata.source === "catalog_categories",
  };
}
