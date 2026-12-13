"use client";

import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
import { useId, type ReactNode } from "react";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, SectionHead, Wrap } from "../../ui";
import { SapilProductCard } from "../product";
import { SapilLink } from "../shared/SapilLink";
import type { HomeProduct } from "./cmsSections";
import { HomeSection } from "./HomeParts";
import { RAIL_HEAD_DESKTOP_ONLY, RailControls, RailFooter, useRail } from "./useRail";

export type ProductRailProps = {
  sectionId: string;
  band?: boolean;
  eyebrow: ReactNode;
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
  // D56: the automatic-discount price per card, one discovery request for the rail (as SA).
  const cardOffer = useCardOffers(products.map(({ product }) => product.id));
  const t = useSapilCopy();
  const headingId = useId();
  const { railRef, ...rail } = useRail<HTMLDivElement>(24);
  const controls = <RailControls atStart={rail.atStart} atEnd={rail.atEnd} prev={rail.prev} next={rail.next} />;
  const shopAll = viewAll ? (
    <Button variant="link" href={viewAll.href} LinkComponent={SapilLink}>
      {viewAll.label}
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
            <div className={`flex gap-[24px] items-center ${RAIL_HEAD_DESKTOP_ONLY}`}>
              {shopAll}
              {controls}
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
              <SapilProductCard product={product} imageSizes={HOME_RAIL_SIZES} promoPrice={cardOffer(product.id).promoPrice} />
            </div>
          ))}
        </div>
        <RailFooter start={shopAll} controls={controls} />
      </Wrap>
    </HomeSection>
  );
}
