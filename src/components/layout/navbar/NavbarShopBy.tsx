"use client";

import { useMemo } from "react";
import { useNavigation } from "@/features/navigation";
import { shopByLinksFromMenu } from "@/features/navigation/utils/shopByLinks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useMarket } from "@/providers/MarketProvider";
import { withoutMarketSegment } from "@/lib/site/marketLink";
import { shopByChip, shopByList, shopByRow } from "@/styles/siteChrome";

/** How many chips the row holds (it scrolls sideways). */
const SHOP_BY_LIMIT = 20;

/**
 * The "Shop by" chips under the header on phones and tablets (QA-62, the owner: "earlier we used to
 * have categories like incense, perfume oils, where have they gone?"; the live store shows them,
 * the site drew them only inside the menu). Only the market's Shop-by menu (admin: Website →
 * Navigation, slot "Shop by"): no row without one (QA-69, the owner: the header menu's collections
 * made a row nobody chose). From 1201px the header's own menu row shows these.
 */
export function NavbarShopBy({ pathname }: { pathname: string }) {
  const { marketId } = useMarket();
  const { shopByNav } = useNavigation(marketId || undefined);
  const copy = useShopCopy();
  const links = useMemo(() => shopByLinksFromMenu(shopByNav ?? [], SHOP_BY_LIMIT), [shopByNav]);
  if (!links.length) return null;
  const here = withoutMarketSegment(pathname);
  return (
    <nav className={shopByRow} aria-label={copy("shop")}>
      <ul className={shopByList}>
        {links.map((link) => (
          <li key={link.id} className="shrink-0">
            <LocaleLink
              className={shopByChip}
              href={link.href}
              aria-current={here === link.href || here.endsWith(link.href) ? "page" : undefined}
            >
              <span>{link.label}</span>
            </LocaleLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
