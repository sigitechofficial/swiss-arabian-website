import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchProducts = vi.hoisted(() => vi.fn());
const fetchCollectionProducts = vi.hoisted(() => vi.fn());
const fetchScentGroup = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("../api/catalog.service", () => ({
  fetchProducts,
  fetchCollectionProducts,
  fetchScentGroup,
  catalogKeys: { scentGroup: (id: string, zone: string) => ["scent-group", id, zone] },
}));

vi.mock("./ShopperPrice", () => ({ ShopperPrice: () => <span>AED 100</span> }));

import type { CatalogProduct } from "../constants/catalogProducts";
import { opensBelow, PdpScentFamily } from "./PdpScentFamily";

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
  fetchCollectionProducts.mockReset();
  fetchScentGroup.mockReset();
  fetchScentGroup.mockResolvedValue([]);
});

/** UAE-G183: only products of the same family. UAE-G859: other products only, each with its photo. */
describe("PdpScentFamily", () => {
  it("is named after the product's own collection; without one it speaks generally", async () => {
    fetchCollectionProducts.mockResolvedValue({ products: scents(1), pagination: { total: 1 } });
    fetchProducts.mockResolvedValue({ products: scents(1), pagination: { total: 1 } });
    const { unmount } = render(
      wrap(<PdpScentFamily current={current} collection={{ slug: "shaghaf", name: "SHAGHAF." }} familyCode="woody" zoneCode="UAE" />),
    );
    expect(await screen.findByRole("heading", { name: "More from Shaghaf" })).toBeInTheDocument();
    unmount();
    render(wrap(<PdpScentFamily current={current} familyCode="woody" zoneCode="UAE" />));
    expect(await screen.findByRole("heading", { name: "More scents from this family" })).toBeInTheDocument();
  });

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

  const scents = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ id: `s${i}`, slug: `scent-${i}`, title: `Scent ${i}`, imageUrl: "/s.jpg" }));

  it("lists every scent of the product's collection, not its scent type", async () => {
    fetchCollectionProducts.mockResolvedValue({ products: scents(23), pagination: { total: 23 } });
    render(wrap(<PdpScentFamily current={current} collection={{ slug: "shaghaf", name: "shaghaf" }} familyCode="woody" zoneCode="UAE" />));
    await screen.findByRole("list");
    expect(screen.getAllByRole("listitem")).toHaveLength(23);
    expect(fetchCollectionProducts.mock.calls[0][0]).toBe("shaghaf");
    expect(fetchProducts).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: "See all" })).toBeNull();
  });

  it("ends with See all when the collection has more than one request brings", async () => {
    fetchCollectionProducts.mockResolvedValue({ products: scents(48), pagination: { total: 60 } });
    render(wrap(<PdpScentFamily current={current} collection={{ slug: "big", name: "big" }} familyCode={null} zoneCode="UAE" />));
    expect((await screen.findByRole("link", { name: "See all" })).getAttribute("href")).toContain("/collections/big");
  });

  it("without a collection shows 12 of the scent type and See all", async () => {
    fetchProducts.mockResolvedValue({ products: scents(18), pagination: { total: 40 } });
    render(wrap(<PdpScentFamily current={current} familyCode="woody" zoneCode="UAE" />));
    expect((await screen.findByRole("link", { name: "See all" })).getAttribute("href")).toContain(
      "/products?fragranceFamily=woody",
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(12);
  });

  it("opens above the tiles while its whole height fits under the header, else below, else on the larger side", () => {
    expect(opensBelow({ above: 300, below: 500 }, 280)).toBe(false);
    expect(opensBelow({ above: 200, below: 500 }, 280)).toBe(true);
    expect(opensBelow({ above: 200, below: 150 }, 280)).toBe(false);
    expect(opensBelow({ above: 100, below: 150 }, 280)).toBe(true);
    // An open one stays where it is while it fits.
    expect(opensBelow({ above: 300, below: 500 }, 280, true)).toBe(true);
    expect(opensBelow({ above: 300, below: 200 }, 280, true)).toBe(false);
  });

  it("is placed by the real header and tiles, again on scroll, and goes away with its tiles", async () => {
    let tilesTop = 400;
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(280);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.tagName === "HEADER" ? new DOMRect(0, 0, 1000, 100) : new DOMRect(0, tilesTop, 500, 150);
    });
    fetchProducts.mockResolvedValue({ products: scents(3) });
    render(
      <>
        <header />
        {wrap(<PdpScentFamily current={current} familyCode="woody" zoneCode="UAE" />)}
      </>,
    );
    fireEvent.pointerEnter(await screen.findByRole("link", { name: "Scent 1" }), { pointerType: "mouse" });
    const place = () => screen.getByTestId("scent-preview").parentElement!;
    expect(place()).toHaveClass("bottom-full");
    tilesTop = 300;
    fireEvent.scroll(window);
    expect(place()).toHaveClass("top-full");
    tilesTop = -100;
    fireEvent.scroll(window);
    expect(screen.queryByTestId("scent-preview")).toBeNull();
    vi.restoreAllMocks();
  });

  it("a mouse on a tile opens its preview; leaving the row or Escape closes it; touch never opens it", async () => {
    fetchProducts.mockResolvedValue({ products: scents(2), pagination: { total: 2 } });
    render(wrap(<PdpScentFamily current={current} familyCode="woody" zoneCode="UAE" />));
    const tile = await screen.findByRole("link", { name: "Scent 1" });
    const over = (pointerType: string) => {
      const event = new MouseEvent("pointerover", { bubbles: true });
      Object.defineProperty(event, "pointerType", { value: pointerType });
      fireEvent(tile, event);
    };
    over("touch");
    expect(screen.queryByTestId("scent-preview")).toBeNull();
    over("mouse");
    const preview = screen.getByTestId("scent-preview");
    expect(preview).toHaveTextContent("Scent 1");
    expect(preview).toHaveTextContent("AED 100");
    expect(preview).toHaveAttribute("href", expect.stringContaining("/products/scent-1"));
    fireEvent.keyDown(tile, { key: "Escape" });
    expect(screen.queryByTestId("scent-preview")).toBeNull();
    fireEvent.pointerOut(tile);
    over("mouse");
    fireEvent.pointerOut(tile, { relatedTarget: document.body });
    expect(screen.queryByTestId("scent-preview")).toBeNull();
  });

  it("asks for best sellers and leads with a new launch, minis last (owner, 2026-12-25)", async () => {
    const [mini, best, launch] = scents(3);
    fetchProducts.mockResolvedValue({
      products: [{ ...mini, slug: "scent-miniature" }, best, { ...launch, merchBadge: "new" }],
      pagination: { total: 3 },
    });
    render(wrap(<PdpScentFamily current={current} familyCode="woody" zoneCode="UAE" />));
    await screen.findByRole("list");
    expect(fetchProducts).toHaveBeenCalledWith("UAE", expect.objectContaining({ sort: "bestselling", onlySellable: true }));
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("aria-label"))).toEqual(
      [launch, best, mini].map((product) => product.title),
    );
  });

  it("drops a tile whose photo does not load", async () => {
    fetchProducts.mockResolvedValue({ products: scents(3), pagination: { total: 3 } });
    render(wrap(<PdpScentFamily current={current} familyCode="woody" zoneCode="UAE" />));
    const tile = await screen.findByRole("link", { name: "Scent 1" });
    fireEvent.error(tile.querySelector("img")!);
    expect(screen.queryByRole("link", { name: "Scent 1" })).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("shows two rows ending in Show more, which brings in the rest; no button when all fit", async () => {
    const real = window.getComputedStyle;
    const spy = vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
      const style = real.call(window, element, pseudo);
      return element.tagName === "UL"
        ? new Proxy(style, {
            get: (target, key) =>
              key === "gridTemplateColumns" ? Array(7).fill("70px").join(" ") : Reflect.get(target, key, target),
          })
        : style;
    });
    try {
      fetchCollectionProducts.mockResolvedValue({ products: scents(23), pagination: { total: 23 } });
      const first = render(wrap(<PdpScentFamily current={current} collection={{ slug: "shaghaf", name: "shaghaf" }} familyCode={null} zoneCode="UAE" />));
      const more = await screen.findByRole("button", { name: "Show more" });
      expect(screen.getAllByRole("link")).toHaveLength(13);
      fireEvent.click(more);
      expect(screen.getAllByRole("link")).toHaveLength(23);
      expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
      expect(screen.getByRole("link", { name: "Scent 13" })).toHaveFocus();
      expect(screen.queryByTestId("scent-preview")).toBeNull();
      first.unmount();

      fetchCollectionProducts.mockResolvedValue({ products: scents(14), pagination: { total: 14 } });
      render(wrap(<PdpScentFamily current={current} collection={{ slug: "harmony", name: "harmony" }} familyCode={null} zoneCode="UAE" />));
      await screen.findByRole("list");
      expect(screen.getAllByRole("link")).toHaveLength(14);
      expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });
});
