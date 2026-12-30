import { describe, expect, it } from "vitest";
import { policyLinkList } from "@/features/site-pages/policyLinks";
import type { MarketShippingFacts, StorefrontShippingPromise } from "../types/pdpShipping";
import { shippingRows } from "./pdpShipping";

/** The product page's Shipping tab: only what the market has set, never a typed number. */
const promise = (over: Partial<StorefrontShippingPromise> = {}): StorefrontShippingPromise => ({
  zoneDeliveryMethodId: "z",
  partnerCode: "p",
  methodCode: "standard",
  displayName: "Standard",
  isDefault: true,
  estimatedMinDays: 2,
  estimatedMaxDays: 5,
  currencyCode: "KWD",
  baseDeliveryFee: "1.5",
  freeDeliveryThreshold: "20",
  orderCutoff: null,
  leavesOn: null,
  ...over,
});
type Cod = NonNullable<MarketShippingFacts["cashOnDelivery"]>;
const market = (cod: Partial<Cod> | null) => ({
  currencyCode: "KWD",
  cashOnDelivery: cod && { available: true, minOrderAmount: null, maxOrderAmount: null, fee: null, ...cod },
});
const rows = (p: StorefrontShippingPromise | null, cod: Partial<Cod> | null = null) =>
  shippingRows(p, market(cod)).map((row) => `${row.label}: ${row.value}`);

describe("shippingRows", () => {
  it.each([
    ["with a free delivery amount", {}, ["Delivery fee: KWD 1.500 on orders below KWD 20"]],
    ["without one", { freeDeliveryThreshold: null }, ["Delivery fee: KWD 1.500"]],
    ["zero", { baseDeliveryFee: "0" }, ["Delivery fee: Free"]],
    ["unknown", { baseDeliveryFee: null }, []],
  ])("delivery fee %s", (_name, over, expected) => {
    expect(rows(promise(over))).toEqual(expected);
  });

  it.each([
    ["two ends", { lowest: "1", highest: "4" }, ["Delivery fee: KWD 1 to KWD 4 by weight on orders below KWD 20"]],
    ["the same price for every weight", { lowest: "2", highest: "2" }, ["Delivery fee: KWD 2 on orders below KWD 20"]],
    ["free for a light bag only", { lowest: "0", highest: "4" }, ["Delivery fee: KWD 0 to KWD 4 by weight on orders below KWD 20"]],
    ["free for every weight", { lowest: "0", highest: "0" }, ["Delivery fee: Free"]],
  ])("priced by weight, never one end as if it were the price: %s", (_name, feeByWeight, expected) => {
    expect(rows(promise({ feeByWeight }))).toEqual(expected);
  });

  it("no delivery method: no fee row", () => {
    expect(rows(null)).toEqual([]);
  });

  it.each([
    ["offered", {}, ["Cash on delivery: Available"]],
    ["not offered", { available: false }, []],
    ["from an amount", { minOrderAmount: "5" }, ["Cash on delivery: On orders of KWD 5 and over"]],
    ["up to an amount", { maxOrderAmount: "100" }, ["Cash on delivery: On orders up to KWD 100"]],
    [
      "between two, with a fee",
      { minOrderAmount: "5", maxOrderAmount: "100", fee: "0.5" },
      ["Cash on delivery: On orders from KWD 5 to KWD 100", "Cash on delivery fee: KWD 0.500"],
    ],
  ])("cash on delivery %s", (_name, cod, expected) => {
    expect(rows(null, cod)).toEqual(expected);
  });

  it("says a product has no cash on delivery, without its amounts, only where the market offers it", () => {
    const cod = (available: boolean) =>
      shippingRows(null, market({ available, maxOrderAmount: "100", fee: "0.5" }), undefined, false).map((row) => row.value);
    expect(cod(true)).toEqual(["Not available for this product"]);
    expect(cod(false)).toEqual([]);
  });

  it("links only the policy pages the market publishes", () => {
    expect(policyLinkList({ SHIPPING: "/pages/delivery", PRIVACY: "/pages/p" }, ["SHIPPING", "REFUND", "EXCHANGE"])).toEqual([
      { type: "SHIPPING", href: "/pages/delivery", label: "checkout.frame.policy.SHIPPING" },
    ]);
  });
});
