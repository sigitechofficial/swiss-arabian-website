"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  BadgeCheck,
  CreditCard,
  Crown,
  Gift,
  Heart,
  LayoutGrid,
  Repeat,
  MapPin,
  Package,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { stripLocalePrefix } from "@/lib/i18n/localePath";
import { useEmployeeBenefitsAccount } from "@/features/employeeBenefits/hooks/useEmployeeBenefitsAccount";
import { useSubscriptionAccountLinkVisible } from "@/features/subscriptions/hooks/useSubscriptionContext";
import { accountTabNav } from "@/lib/navigation/storeNavigation";
import { brandLinkEnabled } from "@/lib/brand/features";
import { accountTab, accountTabs, accountTabsList } from "@/styles/accountChrome";

import { accountContainer } from "../constants/accountLayout";

/** Same icons the dashboard shortcuts use, so a section looks the same wherever it is linked. */
const TAB_ICONS: Record<string, LucideIcon> = {
  "/account": LayoutGrid,
  "/account/orders": Package,
  "/account/profile": UserRound,
  "/account/addresses": MapPin,
  "/account/payments": CreditCard,
  "/account/rewards": Gift,
  "/account/employee-benefits": BadgeCheck,
  "/account/membership": Crown,
  "/account/wishlist": Heart,
  "/account/subscription": Repeat,
};

/** Tab wording by link (English in `accountTabNav` matches `en.json`). */
const TAB_LABELS: Record<string, MessageKey> = {
  "/account": "account.tab.dashboard",
  "/account/orders": "account.tab.orders",
  "/account/profile": "account.tab.profile",
  "/account/addresses": "account.tab.addresses",
  "/account/payments": "account.tab.payments",
  "/account/rewards": "account.tab.rewards",
  "/account/subscription": "account.tab.subscriptions",
  "/account/employee-benefits": "account.tab.employeeBenefits",
  "/account/membership": "account.tab.membership",
  "/account/wishlist": "account.tab.wishlist",
};

/**
 * Sections without a tab of their own mark the tab they belong to (UAE-G914: Security, Returns and
 * Reviews showed no current section).
 */
const SECTION_TAB: Record<string, string> = {
  "/account/security": "/account/profile",
  "/account/returns": "/account/orders",
  "/account/reviews": "/account/orders",
  "/account/stock-alerts": "/account/wishlist",
};

/** The tab that holds `pathname`. */
export function currentAccountTab(pathname: string, hrefs: readonly string[]): string | null {
  if (pathname === "/account") return hrefs.includes("/account") ? "/account" : null;
  const own = hrefs.find((href) => href !== "/account" && (pathname === href || pathname.startsWith(`${href}/`)));
  if (own) return own;
  const section = Object.keys(SECTION_TAB).find((path) => pathname === path || pathname.startsWith(`${path}/`));
  return section && hrefs.includes(SECTION_TAB[section]!) ? SECTION_TAB[section]! : null;
}

export function AccountTabNav() {
  const t = useShopCopy();
  const pathname = stripLocalePrefix(usePathname() || "/");
  const listRef = useRef<HTMLDivElement>(null);
  const { isEmployee } = useEmployeeBenefitsAccount();
  // Shown while the market sells subscriptions, and to anyone who already has one.
  const subscriptionsLinked = useSubscriptionAccountLinkVisible();
  const tabs = accountTabNav.filter(
    (item) =>
      brandLinkEnabled(item.href) &&
      (item.href !== "/account/employee-benefits" || isEmployee) &&
      (item.href !== "/account/subscription" || subscriptionsLinked),
  );

  const currentHref = currentAccountTab(
    pathname,
    tabs.map((item) => item.href),
  );
  // The strip fades at its end while more tabs wait past it (UAE-G914: no overflow cue).
  const [moreAfter, setMoreAfter] = useState(false);
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const scrolled = Math.abs(list.scrollLeft);
      setMoreAfter(list.scrollWidth - list.clientWidth - scrolled > 4);
    };
    measure();
    list.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(list);
    return () => {
      list.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, [tabs.length]);

  // Scroll only far enough to reveal the current section. Centering it clips the first tab.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current || list.scrollWidth <= list.clientWidth) {
      if (list) list.scrollLeft = 0;
      return;
    }
    const row = list.getBoundingClientRect();
    const tab = current.getBoundingClientRect();
    if (tab.left < row.left) {
      list.scrollLeft -= row.left - tab.left;
    } else if (tab.right > row.right) {
      list.scrollLeft += tab.right - row.right;
    }
  }, [pathname]);

  return (
    <nav className={accountTabs} aria-label={t("account.sections")}>
      <div className={`${accountContainer} ${accountTabsList}`} ref={listRef} data-more-after={moreAfter || undefined}>
        {tabs.map((item) => {
          const active = item.href === currentHref;
          const Icon = TAB_ICONS[item.href];

          return (
            <LocaleLink
              key={item.href}
              href={item.href}
              className={accountTab}
              aria-current={active ? "page" : undefined}
            >
              {Icon ? <Icon size={14} strokeWidth={1.8} aria-hidden="true" /> : null}
              {TAB_LABELS[item.href] ? t(TAB_LABELS[item.href]) : item.label}
            </LocaleLink>
          );
        })}
      </div>
    </nav>
  );
}
