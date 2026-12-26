import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pickPdpMetafields } from "../../utils/pdpMetafields";
import { toCatalogProduct } from "../../utils/toCatalogProduct";
import { PdpComposition } from "./PdpComposition";

/*
 * Swiss Arabian product page, "The composition": everything in view on laptops, an accordion
 * below. The widths are CSS only, so the panels are always in the page.
 */

const product = toCatalogProduct({
  id: "p1",
  slug: "gharam",
  title: "Gharam",
  price: 100,
  currency: "AED",
  sku: "GH-50",
});
const metafields = pickPdpMetafields({
  fragrance_family_text: "Amber, Fresh, Woody",
  size: "50 ML",
  top_note: "Jasmine, Saffron",
  perfumer: "Alberto Morillas",
});

type Props = Parameters<typeof PdpComposition>[0];

function composition({ story = "", ...props }: Partial<Props> & { story?: string } = {}) {
  return (
    <PdpComposition
      product={product}
      content={{ story, notes: [], wear: "", shipping: "", authenticity: "" }}
      metafields={metafields}
      formatLabel="50 ML"
      collectionName="Women's Collection"
      notesHeading="Notes"
      notesRows={[
        { level: "Top", names: "Bergamot, Iris" },
        { level: "Base", names: "Vanilla" },
      ]}
      showNotes={false}
      shippingCopy=""
      resetKey="gharam"
      {...props}
    />
  );
}

const headings = (root: ParentNode = document) =>
  [...root.querySelectorAll("h3 > span")].map((heading) => heading.textContent);

/** The headings of each group, in page order. */
const groups = () =>
  [...document.querySelector("h2")!.nextElementSibling!.children].map((group) => headings(group));

const panelOf = (button: HTMLElement) => document.getElementById(button.getAttribute("aria-controls")!)!;

function detailsRows() {
  const list = document.querySelector("dl");
  expect(list).not.toBeNull();
  return [...list!.querySelectorAll(":scope > div")].map((row) => {
    const term = row.querySelector("dt")?.textContent ?? "";
    const value = row.querySelector("dd")?.textContent ?? "";
    return [term, value];
  });
}

describe("PdpComposition parts", () => {
  it("lists family, perfumer, format and collection, and no house-wide origin (UAE-G363)", () => {
    render(composition());
    expect(detailsRows()).toEqual([
      ["Family", "Amber, Fresh, Woody"],
      ["Perfumer", "Alberto Morillas"],
      ["Format", "50 ML"],
      ["Collection", "Women's Collection"],
    ]);
  });

  it("leaves the perfumer row out when the product has none", () => {
    render(composition({ metafields: pickPdpMetafields({ fragrance_family_text: "Amber", size: "50 ML" }) }));
    expect(detailsRows().map(([term]) => term)).toEqual(["Family", "Format", "Collection"]);
  });

  it("shows no invented values: without facts of its own there are no Details (UAE-G216, G363)", () => {
    render(composition({ metafields: null, formatLabel: "", collectionName: null, story: "A story." }));
    expect(headings()).toEqual(["Story"]);
    expect(document.querySelector("dl")).toBeNull();
  });

  it("leaves out parts with nothing in them (UAE-G216)", () => {
    render(composition());
    expect(headings()).toEqual(["Details"]);
  });

  it("draws nothing at all when the product has nothing to say", () => {
    const { container } = render(
      composition({
        product: { ...product, sku: undefined },
        metafields: null,
        formatLabel: "",
        collectionName: null,
      }),
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the product's own SKU as its code, and none without a SKU (UAE-G219)", () => {
    const { rerender } = render(composition());
    expect(screen.getByText("Product code: GH-50")).toBeInTheDocument();
    rerender(composition({ product: { ...product, sku: undefined } }));
    expect(screen.queryByText(/Product code/)).toBeNull();
  });

  it("lists each layer's notes, with no longevity claim", () => {
    render(composition({ showNotes: true }));
    expect(screen.getByText("Bergamot · Iris")).toBeInTheDocument();
    expect(screen.getByText("Vanilla")).toBeInTheDocument();
    expect(screen.queryByText(/stays on skin/)).toBeNull();
  });

  it("lists the fields with no layout of their own under More details (UAE-G1145)", () => {
    render(
      composition({
        shippingCopy: "Delivered in 2 days.",
        moreDetails: [
          {
            key: "longevity_hours",
            type: "INTEGER",
            isList: false,
            label: "Longevity (hours)",
            group: null,
            display: { kind: "number", value: 8, unit: null },
          },
        ],
      }),
    );
    expect(headings()).toEqual(["Details", "More details", "Shipping"]);
    const list = document.querySelector<HTMLElement>("[data-more-details]")!;
    expect(within(list).getByText("Longevity (hours)", { selector: "dt" }).nextElementSibling).toHaveTextContent("8");
  });
});

describe("PdpComposition accordion (below laptops)", () => {
  it("has every panel in the server's HTML once, closed by CSS only, and no tabs (UAE-G864)", () => {
    const html = renderToString(composition({ story: "A story.", showNotes: true }));
    expect(html.split("A story.")).toHaveLength(2);
    expect(html).not.toMatch(/role="tab|aria-expanded="true"| hidden=/);
    render(composition({ story: "A story.", showNotes: true }));
    for (const button of screen.getAllByRole("button")) {
      expect(panelOf(button)).toHaveClass("max-[1023px]:hidden");
    }
  });

  it("opens one item at a time; tapping the open one closes it", () => {
    render(composition({ story: "A story." }));
    const story = screen.getByRole("button", { name: "Story" });
    const details = screen.getByRole("button", { name: "Details" });
    fireEvent.click(story);
    expect(story).toHaveAttribute("aria-expanded", "true");
    expect(panelOf(story)).not.toHaveClass("max-[1023px]:hidden");
    fireEvent.click(details);
    expect(story).toHaveAttribute("aria-expanded", "false");
    expect(details).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(details);
    expect(details).toHaveAttribute("aria-expanded", "false");
  });

  it("starts closed again for another product", () => {
    const { rerender } = render(composition());
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    rerender(composition({ resetKey: "casablanca" }));
    expect(screen.getByRole("button", { name: "Details" })).toHaveAttribute("aria-expanded", "false");
  });
});

describe("PdpComposition on laptops", () => {
  afterEach(() => vi.useRealTimers());
  const parts = { showNotes: true, shippingCopy: "Delivered in 2 days." };

  it("nothing switches by itself (owner, 2026-12-26)", () => {
    vi.useFakeTimers();
    const { container } = render(composition({ story: "A story.", ...parts }));
    const before = container.innerHTML;
    vi.advanceTimersByTime(10_000);
    expect(container.innerHTML).toBe(before);
  });

  it.each([
    ["no story", 0, [["Notes"], ["Details"], ["Shipping"]], 0],
    ["a short story: the notes go under it", 100, [["Story", "Notes"], ["Details"], ["Shipping"]], 0],
    ["a long story: shipping goes under it", 700, [["Story"], ["Notes", "Details"], ["Shipping"]], 1],
    ["a very long story fills its column", 1200, [["Story"], ["Notes", "Details"], ["Shipping"]], 0],
  ])("%s", (_name, length, expected, tall) => {
    render(composition({ story: "a".repeat(length), ...parts }));
    expect(groups()).toEqual(expected);
    const spans = [...document.querySelector("h2")!.nextElementSibling!.children].map((group) =>
      group.className.includes("row-span-2"),
    );
    expect(spans.indexOf(true)).toBe(tall);
    expect(spans.filter(Boolean)).toHaveLength(1);
  });

  it("a gift set (no notes) keeps the details and shipping beside its story", () => {
    render(composition({ story: "a".repeat(700), ...parts, showNotes: false }));
    expect(groups()).toEqual([["Story"], ["Details"], ["Shipping"]]);
  });
});
