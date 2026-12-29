import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cx, DefaultLink, type SapilLinkComponent, type SapilTint } from "./shared";
import { SubnavChip } from "./Chip";

/**
 * v9 `.wrap`: 1440px max, centred, 24px gutters (16px at ≤900px). `w-full`: v9's
 * `.wrap` is a block; inside the chrome's flex-column `<main>` auto margins would
 * otherwise shrink it to its content, and a page whose content changes after
 * hydration (empty bag, an order that failed to load) would shift sideways.
 */
export function Wrap({
  as: Tag = "div",
  className,
  ...rest
}: HTMLAttributes<HTMLElement> & { as?: ElementType }) {
  return <Tag {...rest} className={cx("w-full max-w-sapil-wrap mx-auto px-sapil-gut", className)} />;
}

export type AnnouncementBarProps = {
  children: ReactNode;
  /** whole bar is a link in v9; omit for a plain bar */
  href?: string;
  LinkComponent?: SapilLinkComponent;
  className?: string;
};

/** v9 `.announce`: the bar above the header, black (owner 2026-12-30; v9 had mint). Use <b> for the highlighted words. */
export function AnnouncementBar({ children, href, LinkComponent = DefaultLink, className }: AnnouncementBarProps) {
  const cls = cx(
    // One line on every screen (a long message ends in "…" instead of growing the header at 375).
    "block bg-sapil-ink text-sapil-white text-[13px] font-[500] text-center py-[10px] px-[16px] whitespace-nowrap overflow-hidden text-ellipsis [&_b]:font-[700]",
    href && "hover:underline hover:underline-offset-[3px]",
    className,
  );
  return href ? (
    <LinkComponent href={href} className={cls}>
      {children}
    </LinkComponent>
  ) : (
    <div className={cls}>{children}</div>
  );
}

export type SubnavItem = {
  label: ReactNode;
  href: string;
  color: SapilTint;
  current?: boolean;
  sale?: boolean;
};

export type SubnavProps = {
  /** "Shop by" (also the nav's accessible name) */
  label: string;
  items: SubnavItem[];
  /** right-aligned note, hidden at ≤900px (the chips need the room) */
  info?: ReactNode;
  LinkComponent?: SapilLinkComponent;
  className?: string;
};

/** v9 `.subnav`: white row of pastel chips under the header; scrolls sideways when the chips don't fit. */
export function Subnav({ label, items, info, LinkComponent, className }: SubnavProps) {
  return (
    <nav aria-label={label} className={cx("bg-sapil-white border-b border-sapil-line", className)}>
      <Wrap className="flex items-center gap-[8px] h-[54px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-760:h-[52px]">
        <span className="text-[12px] font-[700] tracking-[.08em] uppercase text-sapil-ink-2 me-[8px] flex-none">
          {label}
        </span>
        {items.map((it) => (
          <SubnavChip
            key={it.href}
            href={it.href}
            color={it.color}
            current={it.current}
            sale={it.sale}
            LinkComponent={LinkComponent}
          >
            {it.label}
          </SubnavChip>
        ))}
        {info && (
          <span className="ms-auto ps-[16px] flex-none text-[13px] text-sapil-ink-2 whitespace-nowrap max-900:hidden">{info}</span>
        )}
      </Wrap>
    </nav>
  );
}
