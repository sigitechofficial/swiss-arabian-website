import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { pickPdpMetafields } from "../../utils/pdpMetafields";
import { toCatalogProduct } from "../../utils/toCatalogProduct";
import { PdpComposition } from "./PdpComposition";

/*
 * Swiss Arabian product page, "Details" tab: the rows come from the product's
 * PDP metafields (family, size) and its collection. Pins what `5a55282` showed.
 */

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
}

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

function renderComposition(
  fields = metafields,
  {
    story = "A story.",
    collectionName = "Women's Collection",
    item = product,
  }: { story?: string; collectionName?: string | null; item?: typeof product } = {},
) {
  return render(
    <PdpComposition
      product={item}
      content={{ story, notes: [], wear: "", shipping: "", authenticity: "" }}
      metafields={fields}
      formatLabel={fields?.size ?? ""}
      collectionName={collectionName}
      notesHeading="Notes"
      notesRows={[]}
      showNotes={false}
      shippingCopy=""
      resetKey="gharam"
    />,
  );
}

function detailsRows() {
  const list = document.querySelector("dl");
  expect(list).not.toBeNull();
  return [...list!.querySelectorAll(":scope > div")].map((row) => {
    const term = row.querySelector("dt")?.textContent ?? "";
    const value = row.querySelector("dd")?.textContent ?? "";
    return [term, value];
  });
}

describe("PdpComposition Details", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("lists family, perfumer, format and collection, and no house-wide origin (desktop tabs, UAE-G363)", () => {
    stubMatchMedia(false);
    renderComposition();
    fireEvent.click(screen.getByRole("tab", { name: "Details" }));
    const panel = document.querySelector("dl")!.closest("[role=tabpanel]") as HTMLElement;
    expect(panel.hidden).toBe(false);
    expect(detailsRows()).toEqual([
      ["Family", "Amber, Fresh, Woody"],
      ["Perfumer", "Alberto Morillas"],
      ["Format", "50 ML"],
      ["Collection", "Women's Collection"],
    ]);
  });

  it("opens the same rows from the phone accordion", () => {
    stubMatchMedia(true);
    renderComposition();
    const button = screen.getAllByRole("button", { name: /Details/ }).find((b) => b.hasAttribute("aria-expanded"))!;
    fireEvent.click(button);
    const panel = document.querySelector("dl")!.closest("[role=tabpanel]") as HTMLElement;
    expect(panel.hidden).toBe(false);
    expect(within(panel).getByText("Amber, Fresh, Woody")).toBeInTheDocument();
    expect(detailsRows()).toHaveLength(4);
  });

  it("renders the same at every width: nothing expanded, the first panel kept closed on phones by CSS (UAE-G864)", () => {
    stubMatchMedia(true);
    const { container } = renderComposition();
    // The accordion items start closed whatever the width (the server renders this too).
    expect(container.querySelectorAll('[aria-expanded="true"]')).toHaveLength(0);
    const panels = [...container.querySelectorAll<HTMLElement>("[role=tabpanel]")];
    const shown = panels.filter((panel) => !panel.hidden);
    expect(shown).toHaveLength(1);
    expect(shown[0]!.className).toContain("max-[767px]:hidden");
    // Tapping the item opens it for real; tapping again closes it.
    const button = screen.getAllByRole("button").find((b) => b.hasAttribute("aria-expanded"))!;
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves the perfumer row out when the product has none", () => {
    stubMatchMedia(false);
    renderComposition(pickPdpMetafields({ fragrance_family_text: "Amber", size: "50 ML" }));
    fireEvent.click(screen.getByRole("tab", { name: "Details" }));
    expect(detailsRows().map(([term]) => term)).toEqual(["Family", "Format", "Collection"]);
  });

  it("shows no invented values: without facts of its own there is no Details tab (UAE-G216, G363)", () => {
    stubMatchMedia(false);
    renderComposition(pickPdpMetafields({ top_note: "Oud" }), { collectionName: null });
    expect(screen.queryByRole("tab", { name: "Details" })).toBeNull();
    expect(screen.queryByText("United Arab Emirates")).toBeNull();
  });
});

describe("PdpComposition tabs (UAE-G216)", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("leaves out tabs with nothing in them", () => {
    stubMatchMedia(false);
    renderComposition(metafields, { story: "" });
    const tabs = screen.getAllByRole("tab").map((tab) => tab.textContent);
    expect(tabs).toEqual(["Details"]);
  });

  it("keeps the story tab when there is a story", () => {
    stubMatchMedia(false);
    renderComposition();
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Story", "Details"]);
  });

  it("shows the product's own SKU as its code", () => {
    stubMatchMedia(false);
    renderComposition();
    expect(screen.getByText("Product code: GH-50")).toBeTruthy();
  });

  it("shows no code for a product without a SKU (never a made-up one, UAE-G219)", () => {
    stubMatchMedia(false);
    renderComposition(metafields, {
      item: toCatalogProduct({ id: "p2", slug: "turbo-lighter", title: "Turbo Lighter", price: 10, currency: "AED" }),
    });
    expect(screen.queryByText(/Product code/)).toBeNull();
  });
});

describe("PdpComposition notes", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("lists each layer's notes, with no longevity claim", () => {
    stubMatchMedia(false);
    render(
      <PdpComposition
        product={product}
        content={{ story: "", notes: [], wear: "", shipping: "", authenticity: "" }}
        metafields={null}
        formatLabel=""
        notesHeading="Notes"
        notesRows={[
          { level: "Top", names: "Bergamot, Iris" },
          { level: "Base", names: "Vanilla" },
        ]}
        showNotes
        shippingCopy=""
        resetKey="gharam"
      />,
    );
    expect(screen.getByText("Bergamot · Iris")).toBeInTheDocument();
    expect(screen.getByText("Vanilla")).toBeInTheDocument();
    expect(screen.queryByText(/stays on skin/)).toBeNull();
  });
});

describe("PdpComposition More details (UAE-G1145)", () => {
  beforeEach(() => vi.unstubAllGlobals());

  const longevity = {
    key: "longevity_hours",
    type: "INTEGER",
    isList: false,
    label: "Longevity (hours)",
    group: null,
    display: { kind: "number", value: 8, unit: null },
  } as const;

  it("a tab of its own after Details, listing the fields with no layout of their own", () => {
    stubMatchMedia(false);
    render(
      <PdpComposition
        product={product}
        content={{ story: "", notes: [], wear: "", shipping: "", authenticity: "" }}
        metafields={metafields}
        formatLabel="50 ML"
        notesHeading="Notes"
        notesRows={[]}
        showNotes={false}
        shippingCopy=""
        resetKey="gharam"
        moreDetails={[longevity]}
      />,
    );
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Details", "More details"]);
    fireEvent.click(screen.getByRole("tab", { name: "More details" }));
    const list = document.querySelector("[data-more-details]")!;
    const panel = list.closest("[role=tabpanel]") as HTMLElement;
    expect(panel.hidden).toBe(false);
    expect(within(panel).getByText("Longevity (hours)", { selector: "dt" }).nextElementSibling).toHaveTextContent("8");
  });

  it("no such fields: no tab", () => {
    stubMatchMedia(false);
    renderComposition();
    expect(screen.queryByRole("tab", { name: "More details" })).toBeNull();
    expect(document.querySelector("[data-more-details]")).toBeNull();
  });
});
