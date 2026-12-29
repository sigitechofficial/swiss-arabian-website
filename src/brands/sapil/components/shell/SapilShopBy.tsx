"use client";

import { useSapilCopy } from "../../i18n/SapilCopy";
import { Subnav, type SubnavItem } from "../../ui";
import { SapilLink } from "../shared/SapilLink";
import { useSapilPrice } from "../shared/useSapilPrice";
import { featuredPriceTier, isCurrentHref, type ShopByChip } from "./shellData";

export type SapilShopByProps = {
  chips: ShopByChip[];
  pathname: string;
  currency: string | null;
  /** market price edits (Under X); the middle one gets the sale chip */
  priceEditTiers: number[];
  /** market free-delivery threshold; the info text is hidden without it */
  freeDeliveryThreshold: number | null;
  cashOnDelivery: boolean | null;
};

/** The sale chip for the market's featured price edit, when it has tiers. */
export function priceEditChip(tiers: number[], currency: string | null, label: (amount: string) => string, price: (n: number, c: string) => string) {
  const tier = featuredPriceTier(tiers);
  if (tier == null || !currency) return null;
  return {
    id: `under-${tier}`,
    label: label(price(tier, currency)),
    href: `/products?under=${tier}`,
    color: "pink" as const,
    sale: true,
  };
}

/**
 * v9 `.subnav`: the "Shop by" chips. Renders nothing without chips. The delivery / payment note at its
 * end ("Free delivery from … · Pay on delivery") is not shown (owner 2026-12-29); the top bar and the
 * product page still tell the shopper both.
 */
export function SapilShopBy({ chips, pathname, currency, priceEditTiers }: SapilShopByProps) {
  const t = useSapilCopy();
  const price = useSapilPrice();
  const sale = priceEditChip(priceEditTiers, currency, (amount) => t("shell.underPrice", { amount }), price);
  const items: SubnavItem[] = [...chips, ...(sale ? [sale] : [])].map((c) => ({
    label: c.label,
    href: c.href,
    color: c.color,
    sale: c.sale,
    current: isCurrentHref(c.href, pathname) && !c.href.includes("?"),
  }));
  if (!items.length) return null;
  return (
    <Subnav
      label={t("shell.shopBy")}
      items={items}
      LinkComponent={SapilLink}
    />
  );
}
