import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cx, DefaultLink, type SapilLinkComponent } from "./shared";

/**
 * Small label text (once v9's uppercase "eyebrow" kicker). Owner 2026-12-30: no eyebrows anywhere; where a label
 * carries information (a field name, a store's type, an order's number) it is plain small grey text.
 */
export const EYEBROW = "font-sapil-sans font-[500] text-[13px] leading-[1.35] text-sapil-ink-2";

export function Eyebrow({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p {...rest} className={cx(EYEBROW, className)} />;
}

/**
 * The heading's emphasised words (v9 `.serif`). Owner 2026-12-30: one style per heading or line, so it
 * takes the heading's own font, weight and style (no italic, no lighter weight). Kept as a span so the
 * admin's emphasis still has a hook; a caller's typography classes are not applied.
 */
export function Serif({ className: _typography, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} />;
}

export type SectionHeadProps = {
  eyebrow?: ReactNode;
  /** heading text before the accent, e.g. "Just landed," */
  title: ReactNode;
  /** accent ending, e.g. "still fizzing." */
  accent?: ReactNode;
  description?: ReactNode;
  /** right-hand side: links, rail arrows */
  actions?: ReactNode;
  as?: ElementType;
  id?: string;
  className?: string;
};

/** v9 `.sec-head`: eyebrow + serif h2 with an accent, optional lead and actions. */
export function SectionHead({ eyebrow: _eyebrow, title, accent, description, actions, as: H = "h2", id, className }: SectionHeadProps) {
  return (
    // The title and the actions (rail arrows) share one centre line (owner 2026-12-30: "align the chevrons").
    <div className={cx("flex items-center justify-between gap-[24px] mb-[16px] flex-wrap", className)}>
      <div>
        {/* v9 `.sec-head p` gives the eyebrow ink-2; its 12px top margin is dropped (extra gap above every section) */}
        {/* No eyebrow above section titles (owner 2026-12-30: "remove eyebrows"); the prop stays for callers. */}
        <H
          id={id}
          // As plain text (SEO audit p5, p12) it stays a heading for screen readers.
          {...(H === "p" ? { role: "heading", "aria-level": 2 } : {})}
          // Swiss Arabian's section title size: 20px, 18px on phones, medium (owner 2026-12-29, 2026-12-30).
          className={cx("text-[20px] max-749:text-[18px] font-[500] !leading-[1.15] !tracking-[.02em]", H ==="p" && "sapil-h")}
        >
          {title}
          {accent && (
            <>
              {" "}
              <Serif>{accent}</Serif>
            </>
          )}
        </H>
        {description && <p className="text-sapil-ink-2 max-w-[46ch] mt-[12px]">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export type PriceProps = {
  /** formatted price, e.g. "AED 63" (see formatSapilPrice) */
  value: ReactNode;
  /** struck-out full price */
  was?: ReactNode;
  /** screen-reader word before the was-price (default "was"; pass the page's language) */
  wasLabel?: string;
  /** "card": the product card's price, 20px/600 (17px on phones) over a small 14px was-price; "plain": v9 `.price` (600) */
  variant?: "plain" | "card";
  className?: string;
};

/** v9 `.price` with optional `<s>` was-price. */
export function Price({ value, was, wasLabel = "was", variant = "plain", className }: PriceProps) {
  return (
    <span
      className={cx(
        "tabular-nums",
        variant === "card"
          ? // The price paid reads first, bigger than the struck one (owner 2026-12-18; was 16px/500 over 14px).
            "block text-[18px] leading-[1.2] font-[500] text-sapil-ink max-749:text-[15px]"
          : "font-[500]",
        className,
      )}
    >
      {value}
      {was && (
        <>
          {" "}
          <s className={cx("text-sapil-muted font-[400] ms-[6px]", variant === "card" ? "text-[14px] max-749:text-[13px]" : "text-[.875em]")}>
            <span className="sr-only">{wasLabel} </span>
            {was}
          </s>
        </>
      )}
    </span>
  );
}

const STAR_PATH = "m12 2.8 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z";

export type StarsProps = {
  /** 0–5; rounded to whole stars like v9 */
  rating: number;
  /** accessible name ("4.5 out of 5 stars"), in the page's language */
  label: string;
  /** 16 (review card), 18 (product page), 22 (reviews summary) */
  size?: 16 | 18 | 22;
  className?: string;
};

/** v9 `.stars`: filled + outlined stars in --star. Exposed as one image named by `label`. */
export function Stars({ rating, label, size = 18, className }: StarsProps) {
  const n = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span
      role="img"
      aria-label={label}
      className={cx(
        "flex text-sapil-star",
        size === 22 ? "gap-[4px] [&_svg]:w-[22px] [&_svg]:h-[22px]" : "gap-[3px]",
        size === 18 && "[&_svg]:w-[18px] [&_svg]:h-[18px]",
        size === 16 && "[&_svg]:w-[16px] [&_svg]:h-[16px]",
        className,
      )}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true">
          {i < n ? (
            <path d={STAR_PATH} fill="currentColor" />
          ) : (
            <path d={STAR_PATH} fill="none" stroke="currentColor" strokeWidth="1.6" />
          )}
        </svg>
      ))}
    </span>
  );
}

export type Crumb = { label: ReactNode; href?: string };

/** v9 `.crumbs`: "Home / Blogs". The last item is the current page. */
export function Breadcrumbs({
  items,
  LinkComponent = DefaultLink,
  className,
  label,
}: {
  items: Crumb[];
  LinkComponent?: SapilLinkComponent;
  className?: string;
  /** accessible name of the trail, in the page's language */
  label: string;
}) {
  return (
    <nav aria-label={label} className={cx("text-[10px] leading-[1.4] text-sapil-muted pt-[12px]", className)}>
      {items.map((c, i) => {
        const last = i === items.length - 1;
        return (
          <span key={i}>
            {i > 0 && " / "}
            {c.href && !last ? (
              <LinkComponent href={c.href} className="hover:text-sapil-ink">
                {c.label}
              </LinkComponent>
            ) : (
              <span aria-current={last ? "page" : undefined}>{c.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
