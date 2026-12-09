import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchProducts = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("../api/catalog.service", () => ({ fetchProducts }));

import type { CatalogProduct } from "../constants/catalogProducts";
import { PdpScentFamily } from "./PdpScentFamily";

const current = {
  id: "p1",
  slug: "shaghaf-oud-marine",
  title: "Shaghaf Oud Marine",
  imageUrl: null,
} as CatalogProduct;

function wrap(children: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => fetchProducts.mockReset());

/** UAE-G183: the "Scent:" picker lists only products of the same family. */
describe("PdpScentFamily", () => {
  it("asks for the backend's family code and lists the family", async () => {
    fetchProducts.mockResolvedValue({
      products: [
        {
          productId: "p1",
          slug: "shaghaf-oud-marine",
          name: "Shaghaf Oud Marine",
        },
        { productId: "p2", slug: "ocean-oud", name: "Ocean Oud" },
      ],
    });
    render(
      wrap(
        <PdpScentFamily
          current={current}
          familyCode="marine-woody"
          zoneCode="UAE"
        />,
      ),
    );
    await waitFor(() => expect(fetchProducts).toHaveBeenCalled());
    expect(fetchProducts.mock.calls[0][1]).toMatchObject({
      fragranceFamily: "marine-woody",
    });
  });

  it("tells apart products that share a name by their bottle type and size (C88)", async () => {
    fetchProducts.mockResolvedValue({
      products: [
        {
          id: "p2",
          slug: "tonka",
          title: "Shaghaf Oud Tonka",
          formatLabel: "EDP - 75ML",
        },
        {
          id: "p3",
          slug: "tonka-cpo",
          title: "Shaghaf Oud Tonka",
          formatLabel: "CPO - 12ML",
        },
        {
          id: "p4",
          slug: "ocean-oud",
          title: "Ocean Oud",
          formatLabel: "EDP - 100ML",
        },
      ],
    });
    render(
      wrap(
        <PdpScentFamily
          current={current}
          familyCode="gourmand"
          zoneCode="UAE"
        />,
      ),
    );
    expect(await screen.findByText("EDP - 75ML")).toBeInTheDocument();
    expect(screen.getByText("CPO - 12ML")).toBeInTheDocument();
    // A name of its own needs no second line.
    expect(screen.queryByText("EDP - 100ML")).toBeNull();
  });

  it("shows nothing when the family has no other product (no unrelated stand-ins)", async () => {
    fetchProducts.mockResolvedValue({ products: [] });
    const { container } = render(
      wrap(
        <PdpScentFamily
          current={current}
          familyCode="marine-woody"
          zoneCode="UAE"
        />,
      ),
    );
    await waitFor(() => expect(fetchProducts).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("shows nothing and asks nothing without a family code", () => {
    const { container } = render(
      wrap(
        <PdpScentFamily current={current} familyCode={null} zoneCode="UAE" />,
      ),
    );
    expect(fetchProducts).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole("list")).toBeNull();
  });
});
