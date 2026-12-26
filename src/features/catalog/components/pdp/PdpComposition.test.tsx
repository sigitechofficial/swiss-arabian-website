import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadMessages } from "@/lib/i18n/messages";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { pickPdpMetafields } from "../../utils/pdpMetafields";
import { toCatalogProduct } from "../../utils/toCatalogProduct";
import { PdpComposition } from "./PdpComposition";

/*
 * Swiss Arabian product page, "The composition": tabs of one height from tablets up, an accordion
 * on phones. The widths are CSS only, so the panels are always in the page.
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

const fee = { key: "fee", label: "Delivery fee", value: "AED 16" } as const;

type Props = Parameters<typeof PdpComposition>[0];

function composition({ story = "", ...props }: Partial<Props> & { story?: string } = {}) {
  return (
    <PdpComposition
      product={product}
      content={{ story, notes: [], wear: "", authenticity: "" }}
      metafields={metafields}
      formatLabel="50 ML"
      collectionName="Women's Collection"
      notesHeading="Notes"
      notesRows={[
        { level: "Top", names: "Bergamot, Iris" },
        { level: "Base", names: "Vanilla" },
      ]}
      showNotes={false}
      resetKey="gharam"
      {...props}
    />
  );
}

/** The tabs' names, in page order. */
const headings = () => screen.queryAllByRole("tab").map((tab) => tab.textContent);
const tab = (name: string) => screen.getByRole("tab", { name });
const selected = () => screen.getByRole("tab", { selected: true }).textContent;
const item = (name: string) => screen.getByRole("button", { name });
const panelOf = (button: HTMLElement) => document.getElementById(button.getAttribute("aria-controls")!)!;

/** jsdom has no layout: every cut-off text is `full` tall and shows `shown` of it. */
function stubHeights(full: number, shown: number) {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(full);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(shown);
}

function stubMedia({ phone = false, reducedMotion = false } = {}) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduced-motion") ? reducedMotion : !phone,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

beforeEach(() => stubMedia());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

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
        shippingRows: [fee],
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

describe("PdpComposition tabs", () => {
  const all = { story: "A story.", showNotes: true, shippingRows: [fee] };

  it("links tabs and panels, and keeps only the chosen tab in the Tab order", () => {
    render(composition(all));
    expect(screen.getByRole("tablist")).toHaveAccessibleName("Composition details");
    expect(headings()).toEqual(["Story", "Notes", "Details", "Shipping"]);
    for (const each of screen.getAllByRole("tab")) {
      expect(panelOf(each)).toHaveAttribute("role", "tabpanel");
      expect(panelOf(each)).toHaveAttribute("aria-labelledby", each.id);
      expect(each.tabIndex).toBe(each.textContent === "Story" ? 0 : -1);
    }
  });

  it("one height: every panel lies in one grid cell, the others invisible, not removed", () => {
    render(composition(all));
    fireEvent.click(tab("Notes"));
    for (const each of screen.getAllByRole("tab")) {
      const panel = panelOf(each);
      expect(panel.parentElement).toHaveClass("min-[768px]:[grid-area:1/1]");
      expect(panel.hidden).toBe(false);
      expect(panel.classList.contains("min-[768px]:invisible")).toBe(each.textContent !== "Notes");
    }
  });

  it("arrow keys, Home and End move between tabs", () => {
    render(composition(all));
    const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
    tab("Story").focus();
    press("ArrowRight");
    expect(selected()).toBe("Notes");
    expect(tab("Notes")).toHaveFocus();
    press("End");
    expect(selected()).toBe("Shipping");
    press("ArrowRight");
    expect(selected()).toBe("Story");
    press("ArrowLeft");
    expect(selected()).toBe("Shipping");
    press("Home");
    expect(selected()).toBe("Story");
  });

  it("arrow keys follow the reading direction", async () => {
    render(<ShopLocaleProvider locale="ar" messages={await loadMessages("ar")}>{composition(all)}</ShopLocaleProvider>);
    const tabs = screen.getAllByRole("tab");
    fireEvent.keyDown(tabs[0]!, { key: "ArrowLeft" });
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(tabs[1]!, { key: "ArrowRight" });
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });
});

describe("PdpComposition switching by itself", () => {
  const all = { story: "A story.", showNotes: true };
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  beforeEach(() => vi.useFakeTimers());

  it("shows the next tab every 3 seconds, and stops for good once a tab is picked", () => {
    render(composition(all));
    wait(3000);
    expect(selected()).toBe("Notes");
    wait(3000);
    expect(selected()).toBe("Details");
    wait(3000);
    expect(selected()).toBe("Story");
    fireEvent.click(tab("Story"));
    wait(20_000);
    expect(selected()).toBe("Story");
  });

  it("waits while the pointer or the keyboard is in the section", () => {
    render(composition(all));
    const section = document.querySelector("section")!;
    fireEvent.pointerEnter(section);
    wait(10_000);
    expect(selected()).toBe("Story");
    fireEvent.pointerLeave(section);
    act(() => tab("Story").focus());
    wait(10_000);
    expect(selected()).toBe("Story");
    act(() => tab("Story").blur());
    wait(3000);
    expect(selected()).toBe("Notes");
  });

  it("stops for good at Read more", () => {
    stubHeights(400, 128);
    render(composition(all));
    fireEvent.click(screen.getByRole("button", { name: "Read more" }));
    wait(20_000);
    expect(selected()).toBe("Story");
  });

  it.each([
    ["reduced motion", { reducedMotion: true }],
    ["phones", { phone: true }],
  ])("never with %s", (_name, media) => {
    stubMedia(media);
    render(composition(all));
    wait(20_000);
    expect(selected()).toBe("Story");
  });
});

describe("PdpComposition Read more", () => {
  it("opens and closes a long story, whose whole text is always in the page", () => {
    stubHeights(400, 128);
    render(composition({ story: "A long story." }));
    const button = screen.getByRole("button", { name: "Read more" });
    const box = panelOf(button);
    expect(box).toHaveTextContent("A long story.");
    expect(box).toHaveClass("line-clamp-5");
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveTextContent("Show less");
    // Right after the last word, in the same line of text.
    expect(box).toHaveClass("inline");
    expect(box).not.toHaveClass("line-clamp-5");
    fireEvent.click(button);
    expect(box).toHaveClass("line-clamp-5");
  });

  it("has no button when nothing is cut off", () => {
    stubHeights(128, 128);
    render(composition({ story: "A story." }));
    expect(screen.queryByRole("button", { name: "Read more" })).toBeNull();
  });

  it("closes when another tab is chosen, so an open story does not stretch the others", () => {
    stubHeights(400, 128);
    render(composition({ story: "A long story." }));
    fireEvent.click(screen.getByRole("button", { name: "Read more" }));
    fireEvent.click(tab("Details"));
    expect(screen.queryByRole("button", { name: "Show less" })).toBeNull();
  });

  it("cuts a long More details list too, and opens it for a link that takes the focus", () => {
    stubHeights(400, 128);
    render(
      composition({
        moreDetails: [
          {
            key: "guide",
            type: "URL",
            isList: false,
            label: "Guide",
            group: null,
            display: { kind: "url", url: "https://example.com/guide" },
          },
        ],
      }),
    );
    const button = screen.getByRole("button", { name: "Read more" });
    expect(panelOf(button)).toHaveClass("max-h-32");
    act(() => screen.getByRole("link").focus());
    expect(button).toHaveAttribute("aria-expanded", "true");
  });
});

describe("PdpComposition More details list", () => {
  const field = (n: number) =>
    ({
      key: `f${n}`,
      type: "INTEGER",
      isList: false,
      label: `Field ${n}`,
      group: null,
      display: { kind: "number", value: n, unit: null },
    }) as const;

  it("shows three rows and Read more without measuring, all rows in the page", () => {
    const html = renderToString(composition({ moreDetails: [1, 2, 3, 4].map(field) }));
    expect(html).toContain("Field 4");
    expect(html).toContain("Read more");
    expect(renderToString(composition({ moreDetails: [1, 2, 3].map(field) }))).not.toContain("Read more");
  });
});

describe("PdpComposition label column", () => {
  it("Notes, Details, More details and Shipping share one column, as wide as the longest label", () => {
    render(
      composition({
        showNotes: true,
        shippingRows: [{ key: "cod", label: "Cash on delivery", value: "Available" }],
        policyLinks: [{ type: "REFUND", href: "/pages/refund", label: "checkout.frame.policy.REFUND" }],
        moreDetails: [
          {
            key: "season",
            type: "INTEGER",
            isList: false,
            label: "Season",
            group: null,
            display: { kind: "number", value: 1, unit: null },
          },
        ],
      }),
    );
    for (const name of ["Notes", "Details", "More details", "Shipping"]) {
      const rows = [...panelOf(tab(name)).querySelectorAll("li, dl > div")];
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) expect(row).toHaveClass("grid-cols-[var(--comp-label)_minmax(0,1fr)]", "py-2");
    }
    const panels = panelOf(tab("Notes")).parentElement!.parentElement!;
    expect(panels.style.getPropertyValue("--comp-label-chars")).toBe(String("Cash on delivery".length));
  });
});

describe("PdpComposition Shipping tab", () => {
  it("lists the delivery facts and links the policy pages", () => {
    render(
      composition({
        shippingRows: [fee],
        policyLinks: [{ type: "SHIPPING", href: "/pages/shipping", label: "checkout.frame.policy.SHIPPING" }],
      }),
    );
    const panel = panelOf(tab("Shipping"));
    expect(within(panel).getByText("Delivery fee").nextElementSibling).toHaveTextContent("AED 16");
    expect(panel.querySelector("a")).toHaveAttribute("href", expect.stringContaining("/pages/shipping"));
  });

  it("is there with links only, and not at all with nothing to say", () => {
    const { rerender } = render(
      composition({ policyLinks: [{ type: "REFUND", href: "/pages/refund", label: "checkout.frame.policy.REFUND" }] }),
    );
    expect(headings()).toEqual(["Details", "Shipping"]);
    rerender(composition());
    expect(headings()).toEqual(["Details"]);
  });
});

describe("PdpComposition accordion (phones)", () => {
  it("has every panel in the server's HTML once, closed by CSS only (UAE-G864)", () => {
    const html = renderToString(composition({ story: "A story.", showNotes: true }));
    expect(html.split("A story.")).toHaveLength(2);
    expect(html).not.toMatch(/aria-expanded="true"| hidden=/);
    render(composition({ story: "A story.", showNotes: true }));
    for (const button of screen.getAllByRole("button")) {
      expect(panelOf(button)).toHaveClass("max-[767px]:hidden");
    }
  });

  it("opens one item at a time; tapping the open one closes it", () => {
    render(composition({ story: "A story." }));
    const story = item("Story");
    const details = item("Details");
    fireEvent.click(story);
    expect(story).toHaveAttribute("aria-expanded", "true");
    expect(panelOf(story)).not.toHaveClass("max-[767px]:hidden");
    fireEvent.click(details);
    expect(story).toHaveAttribute("aria-expanded", "false");
    expect(details).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(details);
    expect(details).toHaveAttribute("aria-expanded", "false");
  });

  it("starts closed again for another product", () => {
    const { rerender } = render(composition());
    fireEvent.click(item("Details"));
    rerender(composition({ resetKey: "casablanca" }));
    expect(item("Details")).toHaveAttribute("aria-expanded", "false");
  });
});
