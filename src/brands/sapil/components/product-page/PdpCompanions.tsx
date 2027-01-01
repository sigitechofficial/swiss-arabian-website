"use client";

import { RecommendationSection } from "@/components/shared/RecommendationSection";
import { useRef } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { companionCard, companionRef, useProductCompanions } from "@/features/promotions/hooks/useProductCompanions";
import type { RecommendedProduct } from "@/lib/analytics/siteEvents";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { companionCopy } from "@/features/promotions/types/companions";
import { pricedItem } from "@/features/promotions/utils/itemPrice";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SECTION_PAD, SectionHead, SummaryRow, Wrap, buttonClass, cx } from "../../ui";
import { RailButtons } from "../catalog/RailButtons";
import { SapilProductCard } from "../product";
import { productGender, productTags } from "../product/productCardModel";
import { SapilShopperPrice } from "../shared/SapilShopperPrice";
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
  const bundleRef = useRef<HTMLUListElement>(null);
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
              actions={<RailButtons railRef={bundleRef} gap={16} hideWhenFits previousLabel={t("product.previous")} nextLabel={t("product.next")} />}
            />
            {/* The total box beside the cards from 1100px; below that it goes under them, so the cards keep the
                width (at 926px five places beside it made each card 92px wide, owner 2027-01-01). */}
            <div className="grid grid-cols-[minmax(0,1fr)_300px] gap-[24px] items-start max-1100:grid-cols-1">
              {/* Cards on wider screens; on phones compact rows, as the mood list (owner 2026-12-30): the photo
                  small at the start, name, price and the product link beside it, the tick at the end. The whole
                  card or row selects; the product page is the link under the price. */}
              {/* Every card one size (180px), whether the bundle has two pieces or eight: two do not stretch, many do
                  not shrink; what does not fit slides, with the arrows above (owner 2027-01-01, was five fixed places
                  a row, 92px each at 926px). Phones: one row a piece, as the mood list. */}
              <ul
                ref={bundleRef}
                className="list-none p-0 m-0 flex gap-[16px] overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-[4px] max-749:flex-col max-749:overflow-visible max-749:gap-[10px]"
              >
                {c.pieces.map((product) => {
                  const current = product.sku === data.current?.sku;
                  const on = c.selected.includes(product.sku);
                  const priced = pricedItem(product, c.currency);
                  // Only "This product": the tick already says added or not (owner 2027-01-01).
                  const label = current ? copy.thisProduct : null;
                  // EDP · Women: tells two bottles of one name apart (Bound for Her, Bound for Him).
                  const pills = productTags({ concentration: product.concentration ?? null, tags: product.tags ?? [] }, t);
                  // No gender tag: who the shop says it is for (Bound for Her: "Women" in its details).
                  if (!productGender({ tags: product.tags ?? [] }) && product.targetGender) {
                    pills.push(t(product.targetGender === "WOMEN" ? "product.tagHer" : product.targetGender === "MEN" ? "product.tagHim" : "product.tagUnisex"));
                  }
                  const kind = pills.join(" · ");
                  return (
                    <li
                      key={product.sku}
                      className={cx(
                        "relative flex w-[180px] shrink-0 snap-start flex-col rounded-[22px] bg-sapil-sand p-[12px] max-749:w-full max-749:flex-row max-749:items-center max-749:gap-[12px] max-749:rounded-[18px] max-749:p-[10px] max-749:pe-[14px] border-2 [transition:border-color_.2s] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-sapil-accent/40",
                        !product.inStock ? "opacity-50 border-transparent" : on ? "border-sapil-accent" : "border-transparent hover:border-sapil-line-2",
                      )}
                    >
                      <label className={cx("flex flex-1 min-w-0 flex-col gap-[10px] max-749:flex-row max-749:items-center max-749:gap-[12px]", product.inStock ? "cursor-pointer" : "cursor-not-allowed")}>
                        <span className="block relative shrink-0 w-full aspect-square rounded-[16px] bg-sapil-tile overflow-hidden max-749:w-[72px] max-749:aspect-[1/1.15] max-749:rounded-[12px]">
                          {product.image ? (
                            <MediaImage src={product.image} alt={t("product.imageAlt", { name: product.title })} fill sizes="(max-width: 749px) 72px, 200px" className="object-contain p-[10px] max-749:p-[6px]" />
                          ) : null}
                          {/* On the photo, as the shop's other badges, so every card's name starts on one line. */}
                          {label ? (
                            <span className="absolute top-[8px] start-[8px] rounded-full bg-sapil-white px-[9px] py-[4px] text-[10px] leading-[1] font-[500] tracking-[.08em] uppercase text-sapil-ink max-749:hidden">
                              {label}
                            </span>
                          ) : null}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-[2px] px-[4px] max-749:px-0">
                          
                          {/* Phones: one row a piece, no names to line up; the photo is too small for the badge. */}
                          {label ? <span className="hidden max-749:block text-[11px] font-[500] tracking-[.12em] uppercase text-sapil-muted">{label}</span> : null}
                          <span className="text-[14px] leading-[1.25] font-[500] max-749:truncate">{product.title}</span>
                          {kind ? <span className="text-[11px] leading-[1.4] tracking-[.08em] uppercase text-sapil-muted">{kind}</span> : null}
                          {/* What this shopper pays for it, as its own page says and the box's sum counts. */}
                          {priced ? <SapilShopperPrice product={priced} className="text-[14px] font-[500] text-sapil-accent tabular-nums" /> : null}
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
                          className="mt-[6px] w-fit whitespace-nowrap px-[4px] text-[13px] text-sapil-muted underline underline-offset-[3px] hover:text-sapil-accent max-749:absolute max-749:bottom-[12px] max-749:end-[50px] max-749:mt-0 max-749:px-0 max-749:text-[12px]"
                        >
                          {t("product.companionsView")}
                        </SapilLocaleLink>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {/* Under the cards (below 1100px): the total and the button side by side, not a button the page's
                  width; phones stack them again. */}
              <aside className="bg-sapil-sand rounded-[24px] p-[22px] max-1100:grid max-1100:grid-cols-[minmax(0,1fr)_minmax(220px,300px)] max-1100:items-end max-1100:gap-x-[32px] max-749:block">
                <div>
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
                </div>
                <button
                  type="button"
                  disabled={!c.ready}
                  onClick={c.addSelected}
                  className={cx(buttonClass("bag"), "w-full mt-[8px] max-1100:mt-0 max-749:mt-[8px] disabled:opacity-50 disabled:cursor-not-allowed")}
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
