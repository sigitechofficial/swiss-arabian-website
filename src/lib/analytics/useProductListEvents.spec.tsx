import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ allowed: true, seen: vi.fn((..._: unknown[]) => true), opened: vi.fn() }));
vi.mock("@/lib/consent/useConsent", () => ({ useConsentFor: () => h.allowed }));
vi.mock("./googleEvents", () => ({ googleViewItemList: h.seen, googleSelectItem: h.opened }));

import { useProductListEvents, type ListedProduct } from "./useProductListEvents";

const A = { sku: "A", title: "One", slug: "one" };
const B = { sku: "B", title: "Two", slug: "two" };

function List({ id, products, visit }: { id: string | null; products: ListedProduct[]; visit?: string }) {
  const onClick = useProductListEvents(id ? { id } : null, products, visit);
  return (
    <div onClickCapture={onClick}>
      {products.map((product) => (
        <div key={product.sku}>
          <a href={`/ar/products/${product.slug}?x=1`} onClick={(event) => event.preventDefault()}>
            {product.title}
          </a>
          <button>Add {product.title}</button>
        </div>
      ))}
    </div>
  );
}

const seenSkus = () =>
  h.seen.mock.calls.map(([, products]) => (products as { item: { sku: string } }[]).map(({ item }) => item.sku));

beforeEach(() => {
  vi.clearAllMocks();
  h.allowed = true;
});

describe("product list events", () => {
  it("report each product once, a next page with only its own products", () => {
    const { rerender } = render(<List id="oud" products={[A]} />);
    rerender(<List id="oud" products={[A]} />);
    rerender(<List id="oud" products={[A, B]} />);
    expect(seenSkus()).toEqual([["A"], ["B"]]);
  });

  it("start again for another list or another search", () => {
    const { rerender } = render(<List id="search_results" visit="oud" products={[A]} />);
    rerender(<List id="search_results" visit="rose" products={[A]} />);
    rerender(<List id="rose" products={[A]} />);
    expect(seenSkus()).toEqual([["A"], ["A"], ["A"]]);
  });

  it("wait for the analytics choice and for the list's own products", () => {
    h.allowed = false;
    const { rerender } = render(<List id="oud" products={[A]} />);
    h.allowed = true;
    rerender(<List id={null} products={[A]} />);
    expect(h.seen).not.toHaveBeenCalled();
    rerender(<List id="oud" products={[A]} />);
    expect(seenSkus()).toEqual([["A"]]);
  });

  it("report a product link, not another button of the card", () => {
    render(<List id="oud" products={[A, B]} />);
    fireEvent.click(screen.getByText("Add Two"));
    expect(h.opened).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Two"));
    expect(h.opened).toHaveBeenCalledWith({ id: "oud", name: null }, { sku: "B", name: "Two" }, 1);
  });
});
