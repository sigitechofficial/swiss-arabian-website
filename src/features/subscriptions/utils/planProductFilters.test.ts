import { describe, expect, it } from "vitest";
import type { PlanProduct } from "../types/subscription.types";
import { EMPTY_PLAN_PRODUCT_FILTER, filterPlanProducts, isFiltering, planFamilyOptions } from "./planProductFilters";

const rows: PlanProduct[] = [
  { variantId: "v1", productId: "p1", sku: "OUD01", name: "Oud 01", families: [{ code: "woody", name: "Woody" }], addedAt: "2026-01-01T00:00:00Z" },
  { variantId: "v2", productId: "p2", sku: "AMB01", name: "Amber and Apricot", families: [{ code: "amber", name: "Amber" }, { code: "fruity", name: "Fruity" }], addedAt: "2026-06-01T00:00:00Z" },
  { variantId: "v3", productId: "p3", sku: "CAS01", name: "Casablanca", families: [], addedAt: null },
];

describe("fragrance picker filters (P1)", () => {
  it("narrows by name or SKU and by family, and orders by name or newest", () => {
    // Featured: the plan's own order.
    expect(filterPlanProducts(rows, EMPTY_PLAN_PRODUCT_FILTER).map((row) => row.sku)).toEqual(["OUD01", "AMB01", "CAS01"]);
    expect(filterPlanProducts(rows, { ...EMPTY_PLAN_PRODUCT_FILTER, sort: "az" }).map((row) => row.name)).toEqual(["Amber and Apricot", "Casablanca", "Oud 01"]);
    expect(filterPlanProducts(rows, { ...EMPTY_PLAN_PRODUCT_FILTER, sort: "za" }).map((row) => row.sku)).toEqual(["OUD01", "CAS01", "AMB01"]);
    expect(filterPlanProducts(rows, { ...EMPTY_PLAN_PRODUCT_FILTER, sort: "newest" }).map((row) => row.sku)).toEqual(["AMB01", "OUD01", "CAS01"]);
    expect(filterPlanProducts(rows, { ...EMPTY_PLAN_PRODUCT_FILTER, search: "cas" }).map((row) => row.sku)).toEqual(["CAS01"]);
    expect(filterPlanProducts(rows, { ...EMPTY_PLAN_PRODUCT_FILTER, search: "oud01" }).map((row) => row.sku)).toEqual(["OUD01"]);
    expect(filterPlanProducts(rows, { ...EMPTY_PLAN_PRODUCT_FILTER, family: "fruity" }).map((row) => row.sku)).toEqual(["AMB01"]);
  });

  it("offers each family once, by name, and knows when the list is narrowed", () => {
    expect(planFamilyOptions(rows, (code) => code.charAt(0).toUpperCase() + code.slice(1))).toEqual([
      { code: "amber", label: "Amber", count: 1 },
      { code: "fruity", label: "Fruity", count: 1 },
      { code: "woody", label: "Woody", count: 1 },
    ]);
    expect(isFiltering(EMPTY_PLAN_PRODUCT_FILTER)).toBe(false);
    expect(isFiltering({ ...EMPTY_PLAN_PRODUCT_FILTER, sort: "newest" })).toBe(false);
    expect(isFiltering({ ...EMPTY_PLAN_PRODUCT_FILTER, family: "amber" })).toBe(true);
  });
});
