"use client";

import { useId, type ReactNode } from "react";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, SectionHead, Wrap } from "../../ui";
import { SapilProductCard } from "../product";
import { SapilLink } from "../shared/SapilLink";
import type { HomeProduct } from "./cmsSections";
import { HomeSection } from "./HomeParts";
import { RAIL_HEAD_DESKTOP_ONLY, RailControls, useRail } from "./useRail";

export type ProductRailProps = {
  sectionId: string;
  band?: boolean;
  eyebrow?: ReactNode;
  title: ReactNode;
  accent?: ReactNode;
  description?: ReactNode;
  products: HomeProduct[];
  /** "Shop all …" link beside the arrows (top sellers); under the rail on phones */
  viewAll?: { label: string; href: string } | null;
};

/** Four cards per view (3 ≤1100, 2 ≤900) inside the 1440px wrap. */
export const HOME_RAIL_SIZES = "(max-width: 900px) 50vw, (max-width: 1100px) 33vw, 340px";

/** v9 product rail (#new, #bestsellers): section head, arrows, four cards per view (3 ≤1100, 2 ≤900). */
export function ProductRail({ sectionId, band, eyebrow, title, accent, description, products, viewAll }: ProductRailProps) {
  const t = useSapilCopy();
  const headingId = useId();
  const { railRef, ...rail } = useRail<HTMLDivElement>(24);
  const controls = <RailControls atStart={rail.atStart} atEnd={rail.atEnd} prev={rail.prev} next={rail.next} />;
  // Beside the title on every screen (owner 2026-12-30: above the rail, "View all" on phones).
  const shopAll = viewAll ? (
    <Button variant="link" href={viewAll.href} LinkComponent={SapilLink} aria-label={viewAll.label}>
      <span className="max-749:hidden">{viewAll.label}</span>
      <span aria-hidden="true" className="hidden max-749:inline">
        {t("home.viewAll")}
      </span>
    </Button>
  ) : null;
  return (
    <HomeSection id={sectionId} band={band} labelledBy={headingId}>
      <Wrap>
        <SectionHead
          as="p"
          id={headingId}
          eyebrow={eyebrow}
          title={title}
          accent={accent}
          description={description}
          actions={
            <div className="flex gap-[24px] items-center">
              {shopAll}
              {/* No arrows on phones: the rail is swiped (owner 2026-12-30). */}
              <div className={RAIL_HEAD_DESKTOP_ONLY}>{controls}</div>
            </div>
          }
        />
        <div
          ref={railRef}
          role="list"
          aria-label={t("home.railLabel")}
          className="grid grid-flow-col auto-cols-[calc((100%-72px)/4)] gap-[24px] overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-[4px] max-1100:auto-cols-[calc((100%-48px)/3)] max-900:auto-cols-[calc(50%-8px)] max-900:gap-[16px]"
        >
          {products.map(({ product }) => (
            <div role="listitem" key={product.id} className="snap-start">
              <SapilProductCard product={product} imageSizes={HOME_RAIL_SIZES} />
            </div>
          ))}
        </div>
      </Wrap>
    </HomeSection>
  );
}
