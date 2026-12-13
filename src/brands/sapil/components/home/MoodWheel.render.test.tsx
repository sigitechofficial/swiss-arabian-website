import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProductSummary } from "@/features/catalog/types/product";
import { productDisplayPrice } from "@/features/catalog/utils/displayPrice";
import { MoodWheel } from "./MoodWheel";
import type { Mood } from "./cmsSections";

/** The shopper's promo prices by product id; the hook's real rule (productDisplayPrice) joins them. */
const promo = vi.hoisted(() => ({ byId: {} as Record<string, number> }));

vi.mock("@/features/promotions/hooks/useProductDisplayPrice", async () => {
  const { productDisplayPrice: rule } = await import("@/features/catalog/utils/displayPrice");
  type P = { id?: string | null; price: number | null; currency?: string | null };
  return {
    useProductDisplayPrice: (p: P | null) => rule(p, p?.id ? promo.byId[p.id] : null),
    useProductDisplayPrices: (ps: P[]) => ps.map((p) => rule(p, p?.id ? promo.byId[p.id] : null)),
  };
});
vi.mock("./HomeBundles", () => ({ useAddBundle: () => ({ added: null, add: vi.fn() }) }));
vi.mock("../shared/useSapilPrice", () => ({ useSapilPrice: () => (n: number, c: string) => `${c} ${n}` }));
vi.mock("../product", () => ({
  SapilProductCard: ({ product }: { product: { title: string } }) => <article>{product.title}</article>,
  SapilProductRow: ({ product }: { product: { title: string } }) => <div>{product.title}</div>,
}));

const item = (id: string, title: string, price: number) => ({
  product: { id, slug: id, title, price, currency: "AED", isSellable: true } as unknown as ProductSummary,
  tileColor: null,
  wasPrice: null,
});

const mood = {
  id: "warm",
  name: "Warm",
  color: "peach",
  line: "Amber and spice",
  notes: [],
  products: [item("amber", "Perfume Amber", 180), item("oud", "Oud", 90), item("rose", "Rose", 60), item("musk", "Musk", 70)],
} as unknown as Mood;

describe("Sapil mood wheel 'Add all' total (D56)", () => {
  beforeEach(() => {
    promo.byId = {};
  });

  it("totals what each card shows: this shopper's price, by the one rule", () => {
    promo.byId = { amber: 162, oud: 95 /* not below 90: ignored */ };
    render(<MoodWheel eyebrow={null} heading="Moods" spinLabel={null} moods={[mood]} />);
    // 162 + 90 + 60 + 70
    expect(screen.getByRole("button", { name: /AED 382/ })).toBeInTheDocument();
  });

  it("without offers it is the sum of the prices", () => {
    render(<MoodWheel eyebrow={null} heading="Moods" spinLabel={null} moods={[mood]} />);
    expect(screen.getByRole("button", { name: /AED 400/ })).toBeInTheDocument();
    expect(productDisplayPrice({ price: 1, currency: "AED" }, null)?.source).toBe("list");
  });
});
