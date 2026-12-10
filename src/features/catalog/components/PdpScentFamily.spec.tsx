import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchProducts = vi.hoisted(() => vi.fn());
const fetchScentGroup = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("../api/catalog.service", () => ({
  fetchProducts,
  fetchScentGroup,
  catalogKeys: { scentGroup: (id: string, zone: string) => ["scent-group", id, zone] },
}));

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

beforeEach(() => {
  fetchProducts.mockReset();
  fetchScentGroup.mockReset();
  fetchScentGroup.mockResolvedValue([]);
});

/** UAE-G183: only products of the same family. UAE-G859: other products only, each with its photo. */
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
          imageUrl: "/a.jpg",
        },
        {
          id: "p3",
          slug: "tonka-cpo",
          title: "Shaghaf Oud Tonka",
          formatLabel: "CPO - 12ML",
          imageUrl: "/b.jpg",
        },
        {
          id: "p4",
          slug: "ocean-oud",
          title: "Ocean Oud",
          formatLabel: "EDP - 100ML",
          imageUrl: "/c.jpg",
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

  it("is a list of other products under its own heading: not the current one, none without a photo (UAE-G859)", async () => {
    fetchProducts.mockResolvedValue({
      products: [
        { id: "p1", slug: "shaghaf-oud-marine", title: "Shaghaf Oud Marine", imageUrl: "/m.jpg" },
        { id: "p2", slug: "ocean-oud", title: "Ocean Oud", imageUrl: "/o.jpg" },
        { id: "p3", slug: "sea-salt", title: "Sea Salt", imageUrl: null },
        { id: "p4", slug: "coral", title: "Coral", imageUrl: "/c.jpg" },
      ],
    });
    render(wrap(<PdpScentFamily current={current} familyCode="marine-woody" zoneCode="UAE" />));
    expect(await screen.findByRole("heading", { name: "More scents from this family" })).toBeInTheDocument();
    const names = screen.getAllByRole("link").map((a) => a.textContent);
    expect(names).toEqual(["Ocean Oud", "Coral"]);
    expect(document.querySelector("[aria-current]")).toBeNull();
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
  it("is a list of other perfumes of the family: this product and its own bottles are left out, nothing is selected (UAE-G201)", async () => {
    fetchProducts.mockResolvedValue({
      products: [
        { id: "p1", slug: "shaghaf-oud-marine", title: "Shaghaf Oud Marine", imageUrl: "/m.jpg" },
        { id: "p1-cpo", slug: "shaghaf-oud-marine-cpo", title: "Shaghaf Oud Marine CPO", imageUrl: "/m2.jpg" },
        { id: "p2", slug: "ocean-oud", title: "Ocean Oud", imageUrl: "/o.jpg" },
      ],
    });
    // The "Bottles and sizes" row's group: the same scent in another bottle.
    fetchScentGroup.mockResolvedValue([{ id: "p1" }, { id: "p1-cpo" }]);
    render(
      wrap(<PdpScentFamily current={current} familyCode="marine-woody" zoneCode="UAE" />),
    );
    expect(await screen.findByRole("heading", { name: "More scents from this family" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Shaghaf Oud Marine CPO")).toBeNull());
    expect(screen.getByText("Ocean Oud")).toBeInTheDocument();
    expect(screen.queryByText("Shaghaf Oud Marine")).toBeNull();
    expect(screen.getByRole("link", { name: /Ocean Oud/ })).not.toHaveAttribute("aria-current");
  });
});
