"use client";

import { useMemo } from "react";
import { useNavigation } from "@/features/navigation";
import { shopByLinks } from "@/features/navigation/utils/shopByLinks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useMarket } from "@/providers/MarketProvider";
import { withoutMarketSegment } from "@/lib/site/marketLink";
import { shopByChip, shopByList, shopByRow } from "@/styles/siteChrome";

/** How many chips the row holds (it scrolls sideways). */
const SHOP_BY_LIMITS = { menu: 20, fallback: 16 };

/**
 * The "Shop by" chips under the header on phones and tablets (QA-62, the owner: "earlier we used to
 * have categories like incense, perfume oils, where have they gone?"; the live store shows them,
 * the site drew them only inside the menu). The market's Shop-by menu (admin: Website → Navigation,
 * slot "Shop by"), else its header menu's collections, the rule Sapil uses. Nothing when neither has
 * a link. From 1201px the header's own menu row shows these.
 */
export function NavbarShopBy({ pathname }: { pathname: string }) {
  const { marketId } = useMarket();
  const { headerNav, shopByNav } = useNavigation(marketId || undefined);
  const copy = useShopCopy();
  const links = useMemo(() => shopByLinks(shopByNav, headerNav, SHOP_BY_LIMITS), [shopByNav, headerNav]);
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
