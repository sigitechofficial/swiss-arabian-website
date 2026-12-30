import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testPromoPrices } from "@/test/displayPriceMock";
import type { CompanionProduct } from "../types/companions";

vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));
const box = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("../hooks/useProductCompanions", async (orig) => ({
  ...(await orig<typeof import("../hooks/useProductCompanions")>()),
  useProductCompanions: () => box.value,
}));
vi.mock("../hooks/useCardOffers", () => ({ useCardOffers: () => () => ({}) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/products/royale",
  useSearchParams: () => new URLSearchParams(),
}));

import { PdpCompanions } from "@/brands/sapil/components/product-page/PdpCompanions";
import { ProductCompanions } from "./ProductCompanions";

const piece = (id: string, amount: string): CompanionProduct =>
  ({
    productId: id,
    variantId: id,
    sku: id,
    slug: id,
    title: id,
    image: null,
    price: null,
    amount,
    inStock: true,
    fragranceFamilyCodes: [],
    rating: null,
  }) as unknown as CompanionProduct;

beforeEach(() => {
  Object.keys(testPromoPrices).forEach((id) => delete testPromoPrices[id]);
  testPromoPrices.royale = 192;
  const pieces = [piece("royale", "240.00"), piece("zahra", "40.00")];
  const summary = { working: false, message: null, subtotal: 280, total: 232, discount: 48 };
  box.value = {
    pending: false,
    empty: false,
    data: { current: pieces[0], groups: [], copy: {} },
    currency: "AED",
    bundle: { id: "b", heading: "Often bought together", products: pieces },
    later: [],
    pieces,
    selected: ["royale", "zahra"],
    toggle: vi.fn(),
    summary,
    ...summary,
    ready: true,
    addSelected: vi.fn(),
  };
});

/** On 30 December 2026 a piece stood at its list price beside a sum with its discount. */
describe.each([
  ["Swiss Arabian", <ProductCompanions key="sa" productId="royale" fallback={null} />],
  ["Sapil", <PdpCompanions key="sapil" productId="royale" money={(n) => String(n)} />],
])("a piece in the box costs what its own page says: %s", (_brand, page) => {
  it("shows the lower price of an automatic offer, and the list price of a piece without one", () => {
    const { container } = render(page);
    const now = [...container.querySelectorAll("li")].map((li) => li.textContent ?? "");
    expect(now[0]).toMatch(/192/);
    expect(now[0]).toMatch(/240/);
    expect(now[1]).toMatch(/40/);
    // The pieces add up to the sum of the box.
    expect(container.textContent).toMatch(/232/);
  });
});
