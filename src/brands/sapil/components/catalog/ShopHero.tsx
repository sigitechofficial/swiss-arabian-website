import type { ReactNode } from "react";
import { EYEBROW } from "../../ui";
import { cx, tintStyle, type SapilTint } from "../../ui/shared";
import { BottleTrio } from "./BottleTrio";

/**
 * v9 `.shop-hero`: pastel banner with kicker, Gloock title, line, bottle count
 * and three bottles. The colour follows what is shown (a collection, all bottles …).
 */
export function ShopHero({
  kind,
  title,
  sub,
  meta,
  color,
  images,
  className,
}: {
  kind: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  /** "48 bottles · from AED 45" */
  meta?: ReactNode;
  color: SapilTint;
  images: string[];
  className?: string;
}) {
  return (
    <header
      style={tintStyle("--hc", color)}
      className={cx(
        // Compact (owner 2026-12-30: the products come into the first view; v9 was 300px+ with an 84px title).
        "relative grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-center gap-[32px] bg-[var(--hc)] rounded-[24px] py-[20px] ps-[32px] pe-[24px] mt-[16px] mb-[12px] overflow-hidden max-900:grid-cols-1 max-900:py-[18px] max-900:px-[18px] max-900:rounded-[20px] max-900:gap-[8px]",
        className,
      )}
    >
      <div>
        <p className={EYEBROW}>{kind}</p>
        <h1 className="font-sapil-display font-[400] text-[clamp(22px,2.24vw,34px)] !leading-[1.05] mt-[6px] mb-[6px] max-900:text-[24px]">{title}</h1>
        {sub ? <p className="text-[14px] text-sapil-ink-2 max-w-[60ch]">{sub}</p> : null}
        {meta ? <p className="mt-[8px] font-[500] text-[13px]">{meta}</p> : null}
      </div>
      <BottleTrio images={images} eager sizes="(max-width: 900px) 40vw, 240px" className="relative h-[140px] w-[280px] max-900:hidden" />
    </header>
  );
}
