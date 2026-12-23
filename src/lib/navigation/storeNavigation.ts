import type { MessageKey } from "@/lib/i18n/messages";

/** An account tab: its link and the message key of its words. */
export type AccountTabItem = {
  href: string;
  labelKey: MessageKey;
};

/** The account area's tabs, in order (some are shown only to some customers, see `AccountTabNav`). */
export const accountTabNav: AccountTabItem[] = [
  { href: "/account", labelKey: "account.tab.dashboard" },
  { href: "/account/orders", labelKey: "account.tab.orders" },
  { href: "/account/profile", labelKey: "account.tab.profile" },
  { href: "/account/addresses", labelKey: "account.tab.addresses" },
  { href: "/account/payments", labelKey: "account.tab.payments" },
  { href: "/account/rewards", labelKey: "account.tab.rewards" },
  { href: "/account/subscription", labelKey: "account.tab.subscriptions" },
  { href: "/account/employee-benefits", labelKey: "account.tab.employeeBenefits" },
  { href: "/account/membership", labelKey: "account.tab.membership" },
  { href: "/account/wishlist", labelKey: "account.tab.wishlist" },
];
