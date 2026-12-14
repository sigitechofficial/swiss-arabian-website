"use client";

import type { Ref } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { railHeading, useEmptyBagRecovery } from "@/features/promotions/hooks/useEmptyBagRecovery";
import { usePromotionQuickAdd } from "@/features/promotions/hooks/usePromotionQuickAdd";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { cx } from "../../ui";
import { SapilLink, useSapilMoney } from "../commerce/shared";
import { AccountPanel } from "../account/AccountChrome";

type Pick = { sku: string; title: string; image: string | null; amount?: string | null; slug: string | null };

/**
 * A pick's price from its amount in the market's currency, in Sapil's money style (QA-111). The
 * API's price text follows the page language's order ("53.00 AED" in Arabic) and is never parsed.
 */
function usePickPrice() {
  const money = useSapilMoney();
  const currency = useMarketCurrency();
  return (pick: Pick): string | null => {
    const amount = Number(pick.amount ?? "");
    return pick.amount && Number.isFinite(amount) && currency ? money(amount, currency) || null : null;
  };
}

/** A row of small v9 tiles with a round "+" that adds one to the bag. */
function PicksRail({
  heading,
  picks,
  addLabel,
  busy,
  onAdd,
  onOpen,
  rootRef,
  className,
}: {
  heading: string;
  picks: Pick[];
  addLabel: string;
  busy: string | null;
  onAdd: (pick: Pick) => void;
  onOpen?: () => void;
  rootRef?: Ref<HTMLDivElement>;
  className?: string;
}) {
  const t = useSapilCopy();
  const priceOf = usePickPrice();
  return (
    <div ref={rootRef} className={cx("mt-[18px]", className)} data-sapil="bag-picks">
      <p className="text-[12px] font-[700] tracking-[.14em] uppercase text-sapil-muted mb-[10px]">{heading}</p>
      <ul className="list-none p-0 m-0 flex gap-[10px] overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-[2px]">
        {picks.map((pick) => (
          // Outlined like checkout's "Don't miss this" cards (owner 2026-12-14): white on the white bag panel needs an edge.
          <li key={pick.sku} className="snap-start shrink-0 w-[min(260px,82%)] flex items-center gap-[12px] bg-sapil-white border border-sapil-line rounded-[16px] p-[10px] pe-[12px]">
            <span className="relative shrink-0 w-[56px] h-[56px] rounded-[12px] bg-sapil-tile overflow-hidden">
              {pick.image ? <MediaImage src={pick.image} alt={t("product.imageAlt", { name: pick.title })} fill sizes="56px" className="object-contain p-[4px]" /> : null}
            </span>
            <span className="min-w-0 flex-1">
              {pick.slug ? (
                <SapilLink href={`/products/${pick.slug}`} onClick={onOpen} className="block text-[14px] leading-[1.25] font-[500] line-clamp-2 hover:text-sapil-accent">
                  {pick.title}
                </SapilLink>
              ) : (
                <span className="block text-[14px] leading-[1.25] font-[500] line-clamp-2">{pick.title}</span>
              )}
              {priceOf(pick) ? <span className="block text-[13px] font-[600] text-sapil-accent tabular-nums">{priceOf(pick)}</span> : null}
            </span>
            <button
              type="button"
              disabled={busy === pick.sku}
              aria-label={`${addLabel || t("bag.add")} ${pick.title}`}
              onClick={() => onAdd(pick)}
              className="shrink-0 w-[34px] h-[34px] rounded-full grid place-items-center bg-sapil-accent text-sapil-white border border-sapil-accent hover:bg-sapil-white hover:text-sapil-accent disabled:opacity-50 disabled:cursor-wait [transition:background_.2s,color_.2s]"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * "Add this to unlock the next reward": the server's picks for the offer in
 * progress (shared `usePromotionQuickAdd`, as on Swiss Arabian), in v9 tiles.
 */
export function SapilQuickAdd({ surface, holdPosition = false, className }: { surface: string; holdPosition?: boolean; className?: string }) {
  const q = usePromotionQuickAdd({ surface, holdPosition });
  if (!q.show) return null;
  return (
    <PicksRail
      heading={q.heading}
      picks={q.products}
      addLabel={q.addLabel}
      busy={q.busy}
      onAdd={(pick) => q.add(pick as (typeof q.products)[number])}
      onOpen={q.trackClick}
      rootRef={q.rootRef}
      className={className}
    />
  );
}

/**
 * The bag page's suggestions: one titled panel per group (account-panel look) with a grid of
 * product tiles, picture first, instead of the drawer's narrow rail.
 */
function PicksPanel({
  id,
  heading,
  picks,
  addLabel,
  busy,
  onAdd,
  onOpen,
}: {
  id: string;
  heading: string;
  picks: Pick[];
  addLabel: string;
  busy: string | null;
  onAdd: (pick: Pick) => void;
  onOpen?: () => void;
}) {
  const t = useSapilCopy();
  const priceOf = usePickPrice();
  return (
    <AccountPanel id={id} title={heading}>
      {/* Each product its own card: a short list (one recently viewed bottle) leaves white space, not grey cells. */}
      <ul
        data-sapil="bag-picks"
        className="list-none grid grid-cols-4 gap-[12px] p-[16px] max-1100:grid-cols-3 max-760:grid-cols-2 max-600:p-[12px]"
      >
        {picks.map((pick) => (
          <li key={pick.sku} className="flex flex-col gap-[10px] rounded-[14px] border border-sapil-line p-[12px]">
            <span className="relative block aspect-square w-full rounded-[14px] bg-sapil-tile overflow-hidden">
              {pick.image ? (
                <MediaImage
                  src={pick.image}
                  alt={t("product.imageAlt", { name: pick.title })}
                  fill
                  sizes="(max-width: 760px) 45vw, 200px"
                  className="object-contain p-[10px]"
                />
              ) : null}
            </span>
            <span className="flex min-w-0 flex-1 items-end gap-[8px]">
              <span className="min-w-0 flex-1">
                {pick.slug ? (
                  <SapilLink
                    href={`/products/${pick.slug}`}
                    onClick={onOpen}
                    className="block text-[14px] leading-[1.25] font-[500] line-clamp-2 hover:text-sapil-accent"
                  >
                    {pick.title}
                  </SapilLink>
                ) : (
                  <span className="block text-[14px] leading-[1.25] font-[500] line-clamp-2">{pick.title}</span>
                )}
                {priceOf(pick) ? <span className="mt-[2px] block text-[13px] font-[600] text-sapil-accent tabular-nums">{priceOf(pick)}</span> : null}
              </span>
              <button
                type="button"
                disabled={busy === pick.sku}
                aria-label={`${addLabel || t("bag.add")} ${pick.title}`}
                onClick={() => onAdd(pick)}
                className="shrink-0 w-[34px] h-[34px] rounded-full grid place-items-center bg-sapil-accent text-sapil-white border border-sapil-accent hover:bg-sapil-white hover:text-sapil-accent disabled:opacity-50 disabled:cursor-wait [transition:background_.2s,color_.2s]"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            </span>
          </li>
        ))}
      </ul>
    </AccountPanel>
  );
}

/**
 * Suggestions in an empty bag (shared `useEmptyBagRecovery`, as on Swiss Arabian).
 * `active: false` holds the request: the bag drawer stays mounted on every page
 * (for its slide-in), so it asks only once it is opened. `layout="panels"` is the bag
 * page's version (a titled panel and product grid per group); the drawer keeps its rails.
 */
export function SapilEmptyBagPicks({
  surface,
  active = true,
  layout = "rails",
}: {
  surface: string;
  active?: boolean;
  layout?: "rails" | "panels";
}) {
  const e = useEmptyBagRecovery(surface, { enabled: active });
  if (!e.groups.length) return null;
  return (
    <>
      {e.groups.map((group, i) =>
        layout === "panels" ? (
          <PicksPanel
            key={group.id || group.heading}
            id={`bag-picks-${i}`}
            heading={railHeading(group.heading)}
            picks={group.products}
            addLabel={e.addLabel}
            busy={e.busy}
            onAdd={(pick) => e.add(group, pick as (typeof group.products)[number])}
            onOpen={() => e.trackClick(group)}
          />
        ) : (
          <PicksRail
            key={group.id || group.heading}
            heading={railHeading(group.heading)}
            picks={group.products}
            addLabel={e.addLabel}
            busy={e.busy}
            onAdd={(pick) => e.add(group, pick as (typeof group.products)[number])}
            onOpen={() => e.trackClick(group)}
          />
        ),
      )}
    </>
  );
}
