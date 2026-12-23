"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  ChevronRight,
  CreditCard,
  Heart,
  LayoutGrid,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  Star,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { Breadcrumbs, Wrap } from "../../ui";
import { cx } from "../../ui/shared";
import { useSapilCopy, type SapilTranslator } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { SapilLink } from "../commerce/shared";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { AccountStatusTone } from "@/features/account/components/AccountStatus";
import {
  customerOrderNote,
  customerOrderStatus,
  type CustomerOrderState,
  type CustomerOrderStatusKind,
} from "@/features/orders/utils/orderStatus";

/**
 * Account sections Sapil links to. Loyalty / rewards, subscriptions, employee
 * benefits and gift box stay on Swiss Arabian's views (their routes exist) but
 * are never linked from Sapil: those features are off in Sapil's brand config.
 */
export const SAPIL_ACCOUNT_NAV: Array<{ href: string; label: SapilCopyKey; tile: SapilCopyKey }> = [
  { href: "/account/orders", label: "account.navOrders", tile: "account.tileOrders" },
  { href: "/account/profile", label: "account.navProfile", tile: "account.tileProfile" },
  { href: "/account/addresses", label: "account.navAddresses", tile: "account.tileAddresses" },
  { href: "/account/wishlist", label: "account.navWishlist", tile: "account.tileWishlist" },
  { href: "/account/reviews", label: "account.navReviews", tile: "account.tileReviews" },
  { href: "/account/returns", label: "account.navReturns", tile: "account.tileReturns" },
  { href: "/account/payments", label: "account.navPayments", tile: "account.tilePayments" },
  { href: "/account/security", label: "account.navSecurity", tile: "account.tileSecurity" },
];

/** "PAYMENT_PENDING" → "Awaiting payment" (Sapil wording; unknown codes in sentence case). */
export function statusText(t: SapilTranslator, status: string | null | undefined): string {
  if (!status) return "";
  const key = `account.status${status.toUpperCase()}` as SapilCopyKey;
  const text = t(key);
  if (text !== key) return text;
  const cleaned = status.toLowerCase().replace(/[_-]+/g, " ").trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

const TONE: Record<string, string> = {
  DELIVERED: "bg-sapil-ok-soft text-sapil-ok",
  PAID: "bg-sapil-ok-soft text-sapil-ok",
  CANCELLED: "bg-sapil-p-peach text-sapil-sale",
  FAILED: "bg-sapil-p-peach text-sapil-sale",
  PAYMENT_PENDING: "bg-sapil-p-butter text-sapil-ink",
  MANUAL_REVIEW: "bg-sapil-p-butter text-sapil-ink",
  REFUND_PENDING: "bg-sapil-p-butter text-sapil-ink",
  // return and exchange requests
  REQUESTED: "bg-sapil-p-butter text-sapil-ink",
  PENDING_REVIEW: "bg-sapil-p-butter text-sapil-ink",
  APPROVED: "bg-sapil-ok-soft text-sapil-ok",
  COMPLETED: "bg-sapil-ok-soft text-sapil-ok",
  REJECTED: "bg-sapil-p-peach text-sapil-sale",
};

/** A shared status tone (refund states, …) in Sapil's colours. */
const SHARED_TONE: Record<AccountStatusTone, string> = {
  success: "bg-sapil-ok-soft text-sapil-ok",
  warning: "bg-sapil-p-butter text-sapil-ink",
  danger: "bg-sapil-p-peach text-sapil-sale",
  accent: "bg-sapil-accent-soft text-sapil-accent",
  muted: "bg-sapil-paper text-sapil-ink-2",
};

/** Sapil's words for each order status; which status and tone is the shared rule (`customerOrderStatus`). */
const ORDER_STATUS_WORDS: Record<CustomerOrderStatusKind, SapilCopyKey> = {
  PAYMENT_PENDING: "account.statusPAYMENT_PENDING",
  CANCELLED: "account.statusCANCELLED",
  REFUND_PENDING: "account.statusREFUND_PENDING",
  REFUNDED: "account.statusREFUNDED",
  REVIEW: "account.statusMANUAL_REVIEW",
  FAILED: "account.statusFAILED",
  OTHER: "account.statusNOT_DELIVERED",
  Placed: "account.stepPlaced",
  Confirmed: "account.stepConfirmed",
  Preparing: "account.stepPreparing",
  Shipped: "account.stepShipped",
  Delivered: "account.stepDelivered",
};

/**
 * An order's pill from the state the server decided for the customer (`customerState`): the shared
 * `customerOrderStatus` picks the status and tone, so Sapil says what Swiss Arabian says.
 */
export function orderStatusPill(
  t: SapilTranslator,
  state: CustomerOrderState,
): { label: string; tone: AccountStatusTone } {
  const { kind, tone } = customerOrderStatus(state);
  return { label: t(ORDER_STATUS_WORDS[kind]), tone };
}

/**
 * An order's pill, and a second one when something else is going on (an open return or exchange, a
 * refund): the shared `customerOrderNote`, so both brands say the same.
 */
export function OrderStatusPills({ state }: { state: CustomerOrderState }) {
  const t = useSapilCopy();
  const note = customerOrderNote(state, useShopCopy());
  return (
    <span className="inline-flex flex-wrap items-center gap-[6px]">
      <StatusPill {...orderStatusPill(t, state)} />
      {note ? <StatusPill {...note} /> : null}
    </span>
  );
}

/** A status in a pill: coloured by `tone` when given, else by the order / request status. */
export function StatusPill({ status, label, tone }: { status?: string; label: string; tone?: AccountStatusTone }) {
  return (
    <span
      className={cx(
        "inline-flex items-center py-[3px] px-[10px] rounded-full text-[12px] font-[600]",
        tone ? SHARED_TONE[tone] : (TONE[(status ?? "").toUpperCase()] ?? "bg-sapil-accent-soft text-sapil-accent"),
      )}
    >
      {label}
    </span>
  );
}

/** Icon per account section (the same icon on its tab and on its overview tile). */
export const SAPIL_ACCOUNT_ICONS: Record<string, LucideIcon> = {
  "/account": LayoutGrid,
  "/account/orders": Package,
  "/account/profile": UserRound,
  "/account/addresses": MapPin,
  "/account/wishlist": Heart,
  "/account/reviews": Star,
  "/account/returns": RotateCcw,
  "/account/payments": CreditCard,
  "/account/security": ShieldCheck,
};

/**
 * Account page frame, laid out like Swiss Arabian's account area: a row of section tabs
 * (icon + label, the current one filled blue), then breadcrumbs, a small eyebrow, the title
 * and the page actions. The whole area sits on a sand band that ends in a hairline, so it
 * stands apart from the footer (which sits on the page's paper colour).
 */
export function AccountPage({
  title,
  accent,
  lede,
  crumb,
  actions,
  nav = true,
  children,
}: {
  title: ReactNode;
  accent?: ReactNode;
  lede?: ReactNode;
  crumb: string;
  actions?: ReactNode;
  nav?: boolean;
  children: ReactNode;
}) {
  const t = useSapilCopy();
  return (
    <div data-sapil-account className="flex-1 bg-sapil-sand border-b border-sapil-line-2">
      {nav ? <AccountTabs /> : null}
      <Wrap className="pt-[20px] pb-[64px] max-900:pb-[48px]">
        <Breadcrumbs
          label={t("content.breadcrumb")}
          items={[
            { label: t("account.home"), href: "/" },
            ...(crumb === t("account.account") ? [] : [{ label: t("account.account"), href: "/account" }]),
            { label: crumb },
          ]}
          LinkComponent={SapilLink}
        />
        <header className="flex flex-wrap items-end justify-between gap-x-[24px] gap-y-[16px] pt-[16px] pb-[28px]">
          <div className="min-w-0">
            <p className="mb-[10px] text-[11px] font-[600] uppercase tracking-[.18em] text-sapil-accent">
              {t("account.dashEyebrow")}
            </p>
            <h1 className="font-sapil-display text-[clamp(1.45rem,2.2vw,1.85rem)] leading-[1.08] tracking-[-0.015em]">
              {title}
              {accent ? <> {accent}</> : null}
            </h1>
            {lede ? <p className="mt-[12px] max-w-[54ch] text-[13px] leading-[1.6] text-sapil-ink-2">{lede}</p> : null}
          </div>
          {actions}
        </header>
        {children}
      </Wrap>
    </div>
  );
}

/** Section tabs: one row that scrolls sideways (no scrollbar) when it does not fit. */
function AccountTabs() {
  const t = useSapilCopy();
  const pathname = usePathname() || "";
  const path = pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(?=\/account)/, "");
  const listRef = useRef<HTMLDivElement>(null);
  const tabs: Array<{ href: string; label: SapilCopyKey }> = [
    { href: "/account", label: "account.navOverview" },
    ...SAPIL_ACCOUNT_NAV,
  ];

  // Scroll only far enough to show the current section (centring it clips the first tab).
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current || list.scrollWidth <= list.clientWidth) {
      if (list) list.scrollLeft = 0;
      return;
    }
    const row = list.getBoundingClientRect();
    const tab = current.getBoundingClientRect();
    if (tab.left < row.left) list.scrollLeft -= row.left - tab.left;
    else if (tab.right > row.right) list.scrollLeft += tab.right - row.right;
  }, [path]);

  return (
    <nav aria-label={t("account.navLabel")} className="border-b border-sapil-line-2">
      <Wrap>
        <div
          ref={listRef}
          className="flex items-center gap-[2px] overflow-x-auto py-[10px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((item) => {
            const current =
              item.href === "/account" ? path === "/account" : path === item.href || path.startsWith(`${item.href}/`);
            const Icon = SAPIL_ACCOUNT_ICONS[item.href];
            return (
              <SapilLink
                key={item.href}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cx(
                  "inline-flex h-[36px] shrink-0 items-center gap-[6px] rounded-full px-[11px] text-[12px] whitespace-nowrap [transition:background-color_.2s,color_.2s]",
                  current
                    ? "bg-sapil-accent px-[14px] font-[600] text-sapil-white shadow-[0_4px_12px_rgba(0,86,150,.22)]"
                    : "text-sapil-ink-2 hover:bg-[rgba(0,86,150,.08)] hover:text-sapil-ink [&_svg]:text-sapil-accent",
                )}
              >
                {Icon ? <Icon size={14} strokeWidth={1.8} aria-hidden="true" className="shrink-0" /> : null}
                {t(item.label)}
              </SapilLink>
            );
          })}
        </div>
      </Wrap>
    </nav>
  );
}

/** Account panel (Swiss Arabian's layout): white, hairline border, a small-caps title bar with an optional link. */
export function AccountPanel({
  title,
  id,
  link,
  children,
  className,
}: {
  title: ReactNode;
  id: string;
  link?: { href: string; label: ReactNode };
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cx(
        "min-w-0 overflow-hidden rounded-[16px] border border-sapil-line bg-sapil-white shadow-[0_8px_28px_rgba(0,0,0,.04)]",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-[16px] border-b border-sapil-line px-[24px] py-[16px] max-600:px-[20px]">
        <h2 id={id} className="font-sapil-sans text-[12px] font-[600] uppercase leading-[normal] tracking-[.1em] text-sapil-ink">
          {title}
        </h2>
        {link ? (
          <SapilLink
            href={link.href}
            className="inline-flex shrink-0 items-center gap-[4px] text-[12.5px] font-[500] text-sapil-accent hover:underline"
          >
            {link.label}
            <ChevronRight size={14} aria-hidden="true" className="rtl:rotate-180" />
          </SapilLink>
        ) : null}
      </header>
      {children}
    </section>
  );
}

/**
 * An empty state in the account pages' look: a white panel with an icon in a soft circle, a
 * short title, one line and the action. Shared by the empty bag and the empty wishlist.
 * `as="h1"` when it is the page's only heading (the empty bag has no other title).
 */
export function EmptyStatePanel({
  icon: Icon,
  title,
  body,
  action,
  as: Heading = "h2",
}: {
  icon: LucideIcon;
  title: ReactNode;
  body: ReactNode;
  action: ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <section className="flex flex-col items-center rounded-[16px] border border-sapil-line bg-sapil-white px-[24px] py-[40px] text-center shadow-[0_8px_28px_rgba(0,0,0,.04)] max-600:py-[32px]">
      <span className="grid size-[64px] place-items-center rounded-full bg-sapil-accent-soft text-sapil-accent" aria-hidden="true">
        <Icon size={28} strokeWidth={1.6} />
      </span>
      <Heading className="mt-[16px] font-sapil-display text-[clamp(1.45rem,2.2vw,1.85rem)] leading-[1.08] tracking-[-0.015em]">{title}</Heading>
      <p className="mt-[10px] max-w-[42ch] text-[14px] leading-[1.6] text-sapil-ink-2">{body}</p>
      <div className="mt-[20px]">{action}</div>
    </section>
  );
}

/** One link of a help panel: where it goes, its wording key and its icon. */
export type HelpLink = { href: string; label: SapilCopyKey; icon: LucideIcon };

/**
 * "Need a hand?": a panel of help links with icons and arrows, and the help note below. Shared by
 * the account overview, order tracking, the contact page and the empty bag, so it looks the same.
 */
export function HelpLinksPanel({ id, links, note = true }: { id: string; links: HelpLink[]; note?: boolean }) {
  const t = useSapilCopy();
  return (
    <AccountPanel id={id} title={t("account.dashHelp")}>
      <ul className="list-none [&_li+li]:border-t [&_li+li]:border-sapil-line">
        {links.map(({ href, label, icon: Icon }) => (
          <li key={`${href}-${label}`}>
            <SapilLink
              href={href}
              className="flex items-center gap-[12px] px-[24px] py-[14px] text-[13px] font-[500] [transition:background-color_.2s] hover:bg-sapil-paper max-600:px-[20px]"
            >
              <Icon size={17} strokeWidth={1.6} aria-hidden="true" className="shrink-0 text-sapil-accent" />
              {t(label)}
              <ChevronRight size={15} aria-hidden="true" className="ms-auto shrink-0 text-[rgba(30,27,24,.3)] rtl:rotate-180" />
            </SapilLink>
          </li>
        ))}
      </ul>
      {note ? (
        <p className="border-t border-sapil-line bg-sapil-paper px-[24px] py-[16px] text-[12px] leading-[1.6] text-sapil-ink-2 max-600:px-[20px]">
          {t("account.dashHelpBody")}
        </p>
      ) : null}
    </AccountPanel>
  );
}

/** Outlined "Sign out" with its icon, as on Swiss Arabian's account page. */
export function SignOutButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-[40px] items-center justify-center gap-[8px] rounded-full border border-[rgba(30,27,24,.22)] bg-transparent px-[20px] text-[12.5px] font-[600] text-sapil-ink [transition:border-color_.2s] hover:border-sapil-ink"
    >
      <LogOut size={15} strokeWidth={1.8} aria-hidden="true" className="rtl:rotate-180" />
      {children}
    </button>
  );
}

/** White rounded card (v9 `.od-card`). */
export function Card({
  title,
  children,
  className,
  headingLevel: H = "h2",
  id,
}: {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  headingLevel?: "h2" | "h3";
  id?: string;
}) {
  return (
    <section className={cx("bg-sapil-white rounded-[24px] py-[24px] px-[26px] max-900:p-[20px]", className)} aria-labelledby={title && id ? id : undefined}>
      {title ? (
        <H
          id={id}
          className={
            H === "h2"
              ? "font-sapil-sans font-[700] text-[20px] leading-[normal] tracking-[-.02em] mb-[6px]"
              : "font-sapil-sans font-[600] text-[13px] leading-[normal] tracking-[.1em] uppercase text-sapil-muted mb-[10px]"
          }
        >
          {title}
        </H>
      ) : null}
      {children}
    </section>
  );
}

/** "We couldn't load … / Try again" (design-system error state). */
export function LoadError({ onRetry, message }: { onRetry?: () => void; message?: ReactNode }) {
  const t = useSapilCopy();
  return (
    <div className="bg-sapil-white rounded-[24px] py-[48px] px-[24px] text-center" role="alert">
      <p className="text-sapil-ink-2">{message ?? t("account.loadFailed")}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="mt-[12px] font-[600] text-[15px] border-b border-current pb-[2px] hover:text-sapil-accent">
          {t("account.tryAgain")}
        </button>
      ) : null}
    </div>
  );
}
