import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cx, DefaultLink, type SapilLinkComponent } from "./shared";

export type ButtonVariant = "dark" | "line" | "link" | "add" | "bag";

// Class strings are written out in full so Tailwind's scanner can see them.
// .btn
const BTN =
  "inline-flex items-center justify-center gap-[8px] h-[48px] px-[24px] rounded-full font-[600] text-[15px] [transition:background_.18s_var(--sapil-ease),color_.18s_var(--sapil-ease),transform_.18s_var(--sapil-ease),box-shadow_.18s_var(--sapil-ease)] active:[transform:scale(.97)] disabled:opacity-50 disabled:cursor-not-allowed";
const VARIANT: Record<ButtonVariant, string> = {
  // .btn.btn-dark
  dark: `${BTN} border border-sapil-accent bg-sapil-accent text-sapil-white hover:bg-sapil-white hover:text-sapil-accent`,
  // .btn.btn-line
  line: `${BTN} border border-sapil-line-2 bg-sapil-card hover:border-sapil-accent`,
  // .link
  link: "font-[600] text-[15px] border-b border-current pb-[2px] [transition:color_.18s] hover:text-sapil-accent",
  // Full-size add-to-bag: the Sapil logo blue, white on hover; never black or green.
  bag: `${BTN} border border-sapil-accent bg-sapil-accent text-sapil-white hover:bg-sapil-white hover:text-sapil-accent`,
  // .add (logo blue, white on hover)
  add: "h-[40px] px-[16px] rounded-full border border-sapil-accent bg-sapil-accent text-sapil-white hover:bg-sapil-white hover:text-sapil-accent font-[600] text-[14px] [transition:background_.18s_var(--sapil-ease),color_.18s_var(--sapil-ease),transform_.18s_var(--sapil-ease)] active:[transform:scale(.95)]",
};

/** Class string for a v9 button, for elements the component cannot render (e.g. a <summary>). */
export function buttonClass(variant: ButtonVariant = "dark"): string {
  return VARIANT[variant];
}

type Common = {
  variant?: ButtonVariant;
  /** .add.done: the "Added" state. Add buttons keep the Sapil blue when added (never green or black);
   *  the label the caller passes (e.g. "Added") tells the shopper. Kept for callers. */
  done?: boolean;
  className?: string;
  children?: ReactNode;
};

export type ButtonProps = Common &
  (
    | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
    | ({ href: string; LinkComponent?: SapilLinkComponent } & Omit<
        AnchorHTMLAttributes<HTMLAnchorElement>,
        "href"
      >)
  );

/** v9 `.btn-dark` / `.btn-line` / `.link` / `.add`, plus `bag` for add-to-bag. Renders a link when `href` is set. */
export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant = "dark", done: _done, className, LinkComponent = DefaultLink, ...rest } = props;
    return <LinkComponent {...rest} className={cx(buttonClass(variant), className)} />;
  }
  const { variant = "dark", done: _done, className, type = "button", ...rest } = props;
  return <button type={type} {...rest} className={cx(buttonClass(variant), className)} />;
}
