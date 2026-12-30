"use client";

import { RecommendationSection } from "@/components/shared/RecommendationSection";
import { useRef, type CSSProperties } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { companionCard, companionRef, useProductCompanions } from "@/features/promotions/hooks/useProductCompanions";
import type { RecommendedProduct } from "@/lib/analytics/siteEvents";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { companionCopy } from "@/features/promotions/types/companions";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SECTION_PAD, SectionHead, SummaryRow, Wrap, buttonClass, cx } from "../../ui";
import { RailButtons } from "../catalog/RailButtons";
import { SapilProductCard } from "../product";
import { SapilLocaleLink } from "../product/SapilLocaleLink";

const RAIL_SIZES = "(max-width: 900px) 50vw, (max-width: 1100px) 33vw, 340px";

/**
 * "Often bought together" on the product page, from the same companion offers
 * as Swiss Arabian (shared `useProductCompanions`): pick the bottles of the
 * first group (all pre-selected, owner 2026-12-18), see the bundle price, add them all to
 * the bag. Further groups are v9 card rails. Nothing when there are none.
 */
export function PdpCompanions({
  productId,
  marketCode,
  money,
  omitGroupIds,
}: {
  productId: string;
  marketCode?: string | null;
  money: (n: number) => string;
  /** Groups the page already shows itself ("also": its own "More to fall for"). */
  omitGroupIds?: string[];
}) {
  const t = useSapilCopy();
  const shopCopy = useShopCopy();
  // The whole bundle starts ticked, so the saving shows at once (owner 2026-12-18).
  const c = useProductCompanions({ productId, marketCode, omitGroupIds });
  if (c.pending || c.empty || !c.data) return null;
  const { data } = c;
  const copy = companionCopy(data.copy, shopCopy);

  return (
    <>
      {c.bundle && c.pieces.length > 0 ? (
        <RecommendationSection
          surface="pdp_bought_together"
          products={c.pieces.filter((p) => p.sku !== data.current?.sku).map(companionRef)}
          aria-labelledby="companion-heading"
          className={`bg-sapil-white ${SECTION_PAD}`}
        >
          <Wrap>
            <SectionHead
              // Product pages: headings only for the product's own content (SEO audit p12).
              as="p"
              id="companion-heading"
              eyebrow={t("product.companionsEyebrow")}
              title={c.bundle.heading}
              // The server says "No extra saving on this selection" when there is none: shown only when the
              // selection saves something (owner 2026-12-30).
              description={c.message && c.discount != null && c.discount > 0 ? c.message : undefined}
            />
            <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-[24px] items-start max-900:grid-cols-1">
              {/* Cards on wider screens; on phones compact rows, as the mood list (owner 2026-12-30): the photo
                  small at the start, name, price and the product link beside it, the tick at the end. The whole
                  card or row selects; the product page is the link under the price. */}
              {/* One even row of up to five cards on laptops (a sixth starts a new row of the same width); between
                  phone and laptop as many 150px cards as fit. */}
              <ul
                style={{ "--sapil-pieces": Math.min(Math.max(c.pieces.length, 1), 5) } as CSSProperties}
                className="list-none p-0 m-0 grid grid-cols-[repeat(var(--sapil-pieces),minmax(0,1fr))] gap-[16px] max-900:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] max-749:grid-cols-1 max-749:gap-[10px]"
              >
                {c.pieces.map((product) => {
                  const current = product.sku === data.current?.sku;
                  const on = c.selected.includes(product.sku);
                  const label = current ? copy.thisProduct : on ? t("product.companionsAdded") : t("product.companionsAdd");
                  return (
                    <li
                      key={product.sku}
                      className={cx(
                        "relative flex flex-col rounded-[22px] bg-sapil-paper p-[12px] max-749:flex-row max-749:items-center max-749:gap-[12px] max-749:rounded-[18px] max-749:p-[10px] max-749:pe-[14px] border-2 [transition:border-color_.2s] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-sapil-accent/40",
                        !product.inStock ? "opacity-50 border-transparent" : on ? "border-sapil-accent" : "border-transparent hover:border-sapil-line-2",
                      )}
                    >
                      <label className={cx("flex flex-1 min-w-0 flex-col gap-[10px] max-749:flex-row max-749:items-center max-749:gap-[12px]", product.inStock ? "cursor-pointer" : "cursor-not-allowed")}>
                        <span className="block relative shrink-0 w-full aspect-square rounded-[16px] bg-sapil-tile overflow-hidden max-749:w-[72px] max-749:aspect-[1/1.15] max-749:rounded-[12px]">
                          {product.image ? (
                            <MediaImage src={product.image} alt={t("product.imageAlt", { name: product.title })} fill sizes="(max-width: 749px) 72px, 200px" className="object-contain p-[10px] max-749:p-[6px]" />
                          ) : null}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-[2px] px-[4px] max-749:px-0">
                          <span className={cx("text-[11px] font-[500] tracking-[.12em] uppercase", on ? "text-sapil-accent" : "text-sapil-muted")}>{label}</span>
                          <span className="text-[14px] leading-[1.25] font-[500] max-749:truncate">{product.title}</span>
                          {/* Sapil's money style ("⃃105", never "⃃105.00"), from the amount; the server's text if none. */}
                          {product.amount != null || product.price ? (
                            <span className="text-[14px] font-[500] text-sapil-accent tabular-nums">
                              {product.amount != null && Number.isFinite(Number(product.amount)) ? money(Number(product.amount)) : product.price}
                            </span>
                          ) : null}
                        </span>
                        <input
                          type="checkbox"
                          checked={on}
                          disabled={!product.inStock}
                          aria-label={product.title}
                          onChange={() => c.toggle(product.sku)}
                          className="absolute top-[18px] end-[18px] shrink-0 w-[22px] h-[22px] accent-[var(--sapil-accent)] max-749:static"
                        />
                      </label>
                      {product.slug ? (
                        <SapilLocaleLink
                          href={`/products/${product.slug}`}
                          className="mt-[6px] w-fit px-[4px] text-[13px] text-sapil-muted underline underline-offset-[3px] hover:text-sapil-accent max-749:absolute max-749:bottom-[12px] max-749:end-[50px] max-749:mt-0 max-749:px-0 max-749:text-[12px]"
                        >
                          {t("product.companionsView")}
                        </SapilLocaleLink>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              <aside className="bg-sapil-paper rounded-[24px] p-[22px]">
                <p className="text-[12px] font-[500] tracking-[.14em] uppercase text-sapil-muted mb-[10px]">{t("product.companionsSummary")}</p>
                {c.subtotal != null && c.total != null && c.discount != null ? (
                  <div>
                    {/* "Before savings" only when there is a saving: otherwise it repeats the total. */}
                    {c.discount > 0 ? (
                      <>
                        <SummaryRow label={copy.before} value={money(c.subtotal)} />
                        <SummaryRow variant="save" label={copy.saving} value={`−${money(c.discount)}`} />
                      </>
                    ) : null}
                    <SummaryRow variant="total" label={copy.total} value={money(c.total)} />
                  </div>
                ) : null}
                <button
                  type="button"
                  disabled={!c.ready}
                  onClick={c.addSelected}
                  className={cx(buttonClass("bag"), "w-full mt-[8px] disabled:opacity-50 disabled:cursor-not-allowed")}
                >
                  {copy.addSelected}
                </button>
              </aside>
            </div>
          </Wrap>
        </RecommendationSection>
      ) : null}
      {c.later.map((group) => (
        <CompanionRail key={group.id} products={group.products.map(companionRef)} heading={group.heading} seeAllPath={group.seeAllPath} seeAll={copy.seeAll}>
          {group.products.map((product) => {
            const card = companionCard(product, c.currency);
            return card ? <SapilProductCard key={product.sku} product={card} imageSizes={RAIL_SIZES} /> : null;
          })}
        </CompanionRail>
      ))}
    </>
  );
}

function CompanionRail({
  heading,
  seeAllPath,
  seeAll,
  products,
  children,
}: {
  products: RecommendedProduct[];
  heading: string;
  seeAllPath: string | null;
  seeAll: string;
  children: React.ReactNode;
}) {
  const t = useSapilCopy();
  const railRef = useRef<HTMLDivElement>(null);
  return (
    <RecommendationSection surface="pdp_companions" products={products} className={SECTION_PAD}>
      <Wrap>
        <SectionHead
          as="p"
          title={heading}
          actions={
            <div className="flex items-center gap-[16px]">
              {seeAllPath ? (
                <SapilLocaleLink href={seeAllPath} className="text-[14px] font-[500] text-sapil-accent hover:underline">
                  {seeAll}
                </SapilLocaleLink>
              ) : null}
              <RailButtons railRef={railRef} gap={24} previousLabel={t("product.previous")} nextLabel={t("product.next")} />
            </div>
          }
        />
        <WishlistStatusScope>
          <div
            ref={railRef}
            className="grid grid-flow-col auto-cols-[calc((100%-72px)/4)] gap-[24px] overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-[4px] [&>*]:snap-start max-1100:auto-cols-[calc((100%-48px)/3)] max-900:auto-cols-[calc(50%-8px)] max-900:gap-[16px]"
          >
            {children}
          </div>
        </WishlistStatusScope>
      </Wrap>
    </RecommendationSection>
  );
}
