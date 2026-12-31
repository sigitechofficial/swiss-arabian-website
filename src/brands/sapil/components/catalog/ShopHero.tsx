import type { ReactNode } from "react";

import { cx, type SapilTint } from "../../ui/shared";
import { BottleTrio } from "./BottleTrio";

/**
 * The listing banner: black (as the footer) with a large white title and its line, the bottles bigger
 * on a soft beige glow (owner 2026-12-31: "too simple"; brand colours only, bold product photography).
 * `color` is kept for callers and no longer tints the banner.
 */
export function ShopHero({
  kind: _kind,
  title,
  sub,
  meta: _meta,
  color: _color,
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
      className={cx(
        // Compact still (owner 2026-12-30: the products come into the first view).
        "relative grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-center gap-[32px] bg-black text-white rounded-[24px] min-h-[312px] py-[32px] ps-[56px] pe-[40px] mt-[16px] mb-[12px] overflow-hidden max-900:grid-cols-[minmax(0,1fr)_auto] max-900:min-h-[180px] max-900:py-[20px] max-900:ps-[20px] max-900:pe-[12px] max-900:rounded-[20px] max-900:gap-[8px]",
        className,
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 end-0 w-[60%] bg-[radial-gradient(closest-side,rgba(255,246,239,.30),rgba(255,246,239,.08)_60%,transparent)] max-900:hidden" />
      <div className="relative">
        <h1 className="font-sapil-display font-[400] text-[clamp(32px,3.6vw,52px)] !leading-[1.05] mt-[4px] mb-[12px] text-white max-900:text-[30px]">{title}</h1>
        {sub ? <p className="text-[16px] text-white/70 max-w-[52ch] max-900:text-[15px]">{sub}</p> : null}
        {/* No bottle count or from-price (owner 2026-12-30, Sapil team). */}
      </div>
      <BottleTrio
        images={images}
        eager
        sizes="(max-width: 900px) 40vw, 360px"
        shadow="drop-shadow(0 24px 24px rgba(0,0,0,.55))"
        className="relative h-[250px] w-[460px] max-1100:w-[380px] max-1100:h-[220px] max-900:h-[150px] max-900:w-[170px] max-480:h-[120px] max-480:w-[130px]"
      />
    </header>
  );
}
