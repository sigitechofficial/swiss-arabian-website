import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cx, DefaultLink, type SapilLinkComponent } from "./shared";

export type IconButtonVariant = "plain" | "outlined" | "arrow";

// Icons are the logo blue on white and turn white on the logo blue when hovered, nothing else
// (owner 2026-12-15: "keep them blue and white only, even on hover"; were ink, with a sand hover).
const BASE =
  "relative w-[44px] h-[44px] grid place-items-center rounded-full text-sapil-accent [transition:background_.18s,color_.18s,border-color_.18s] [&_svg]:w-[22px] [&_svg]:h-[22px]";
const VARIANT: Record<IconButtonVariant, string> = {
  // .icon-btn
  plain: "hover:bg-sapil-accent hover:text-sapil-white",
  // .rail-ctrl .icon-btn: a blue ring; a disabled arrow stays faded, never turns blue.
  outlined:
    "border border-sapil-accent bg-sapil-white not-disabled:hover:bg-sapil-accent not-disabled:hover:text-sapil-white disabled:opacity-[.35] disabled:cursor-default",
  // Rail and slider arrows, as Swiss Arabian's landing page (owner 2027-01-02): a 32px thin ring on no fill, a 16px
  // chevron; hover darkens ring and chevron, nothing fills; a disabled arrow fades. The press area is 4px wider.
  arrow:
    "!w-[32px] !h-[32px] [&_svg]:!w-[16px] [&_svg]:!h-[16px] border border-sapil-line bg-transparent !text-sapil-ink before:absolute before:-inset-[4px] before:rounded-full before:content-[''] not-disabled:hover:border-sapil-ink disabled:opacity-30 disabled:cursor-default",
};

type Common = {
  /** Accessible name; icon buttons have no visible text. */
  label: string;
  variant?: IconButtonVariant;
  /** .bag-count badge (e.g. items in the bag) */
  badge?: number;
  /** replay the .bump animation on the badge (change `key` to re-run) */
  bump?: boolean;
  className?: string;
  children: ReactNode;
};

export type IconButtonProps = Common &
  (
    | ({ href?: undefined; ref?: Ref<HTMLButtonElement> } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">)
    | ({ href: string; LinkComponent?: SapilLinkComponent } & Omit<
        AnchorHTMLAttributes<HTMLAnchorElement>,
        "href" | "children"
      >)
  );

function Badge({ n, bump }: { n: number; bump?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "absolute top-[4px] end-[2px] min-w-[18px] h-[18px] px-[5px] rounded-[9px] bg-sapil-accent text-sapil-white ring-2 ring-sapil-white text-[11px] font-[500] grid place-items-center tabular-nums",
        bump && "animate-sapil-bump",
      )}
    >
      {n}
    </span>
  );
}

/** v9 `.icon-btn` (44px round), `.rail-ctrl .icon-btn` when outlined, optional `.bag-count`. */
export function IconButton(props: IconButtonProps) {
  const inner = (
    <>
      {props.children}
      {props.badge !== undefined && <Badge n={props.badge} bump={props.bump} />}
    </>
  );
  if (props.href !== undefined) {
    const { label, variant = "plain", badge: _b, bump: _u, className, children: _c, LinkComponent = DefaultLink, ...rest } = props;
    return (
      <LinkComponent {...rest} aria-label={label} className={cx(BASE, VARIANT[variant], className)}>
        {inner}
      </LinkComponent>
    );
  }
  const { label, variant = "plain", badge: _b, bump: _u, className, children: _c, type = "button", ...rest } = props;
  return (
    <button type={type} {...rest} aria-label={label} className={cx(BASE, VARIANT[variant], className)}>
      {inner}
    </button>
  );
}
