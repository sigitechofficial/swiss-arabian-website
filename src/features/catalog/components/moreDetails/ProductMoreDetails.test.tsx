import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { loadMessages, withoutBidiIsolates } from "@/lib/i18n/messages";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { dir } from "@/lib/i18n/locales";
import { loadSapilMessages } from "@/brands/sapil/i18n/load";
import { SapilCopyProvider } from "@/brands/sapil/i18n/SapilCopy";
import { SAPIL_MORE_DETAILS_CLASSES, useSapilMoreDetailsWords } from "@/brands/sapil/components/product-page/moreDetails";
import { CollectionMoreDetails } from "@/brands/sapil/components/catalog/CollectionMoreDetails";
import type { StorefrontMetafield, StorefrontMetafieldDisplay } from "../../types/storefrontMetafields";
import { MoreDetailsRows, ProductMoreDetails } from "./ProductMoreDetails";
import { SHOP_MORE_DETAILS_CLASSES, ShopCollectionMoreDetails } from "./ShopMoreDetails";
import { useShopMoreDetailsWords } from "./useShopMoreDetailsWords";

const pathname = vi.hoisted(() => ({ current: "/" }));
vi.mock("next/navigation", async (load) => ({
  ...(await load<typeof import("next/navigation")>()),
  usePathname: () => pathname.current,
}));
vi.mock("@/lib/storefront/MarketTimeZoneProvider", () => ({ useMarketTimeZone: () => "Asia/Dubai" }));

const field = (key: string, label: string, display: StorefrontMetafieldDisplay, isList = false): StorefrontMetafield => ({
  key,
  type: "SINGLE_LINE_TEXT",
  isList,
  label,
  group: null,
  display,
});

const FIELDS: StorefrontMetafield[] = [
  field("longevity_hours", "Longevity (hours)", { kind: "number", value: 8, unit: null }),
  field("net_weight", "Net weight", { kind: "number", value: 1250.5, unit: "g" }),
  field("vegan", "Vegan", { kind: "boolean", value: true }),
  field("refillable", "Refillable", { kind: "boolean", value: false }),
  field("launched", "Launched", { kind: "date", value: "2026-03-05", withTime: false }),
  field("restock_at", "Back in stock", { kind: "date", value: "2026-12-19T20:30:00Z", withTime: true }),
  field("care_url", "Care guide", { kind: "url", url: "https://care.example.com/guide" }),
  field("story_url", "Our story", { kind: "url", url: "/pages/our-story" }),
  field("box_photo", "Gift box", {
    kind: "file",
    url: "https://cdn.example.com/box.webp",
    alt: "The gift box",
    width: 800,
    height: 400,
    mimeType: "image/webp",
  }),
  field("leaflet", "Leaflet", { kind: "file", url: "/catalog/media/leaflet.pdf", alt: null, width: null, height: null, mimeType: "application/pdf" }),
  field("pairs_with", "Pairs with", { kind: "reference", ownerType: "PRODUCT", title: "Gharam", handle: "gharam" }),
  field("seasons", "Seasons", { kind: "list", items: [{ kind: "text", text: "Spring" }, { kind: "text", text: "Summer" }] }, true),
  field(
    "photos",
    "Photos",
    {
      kind: "list",
      items: [
        { kind: "file", url: "/catalog/media/a.png", alt: null, width: null, height: null, mimeType: "image/png" },
        { kind: "file", url: "/catalog/media/b.png", alt: "Back", width: 300, height: 600, mimeType: "image/png" },
      ],
    },
    true,
  ),
  field(
    "range",
    "In the range",
    {
      kind: "list",
      items: [
        { kind: "reference", ownerType: "COLLECTION", title: "Oud", handle: "oud" },
        { kind: "reference", ownerType: "PRODUCT", title: "Layali", handle: "layali" },
      ],
    },
    true,
  ),
];

function ShopBlock({ fields }: { fields: StorefrontMetafield[] }) {
  return <ProductMoreDetails fields={fields} words={useShopMoreDetailsWords()} classes={SHOP_MORE_DETAILS_CLASSES} />;
}

function SapilRows({ fields }: { fields: StorefrontMetafield[] }) {
  return (
    <dl>
      <MoreDetailsRows fields={fields} words={useSapilMoreDetailsWords()} classes={SAPIL_MORE_DETAILS_CLASSES} />
    </dl>
  );
}

async function inLanguage(locale: string, ui: ReactNode) {
  pathname.current = locale === "en" ? "/products/x" : `/${locale}/products/x`;
  const [messages, sapil] = await Promise.all([loadMessages(locale), loadSapilMessages(locale)]);
  return render(
    <ShopLocaleProvider locale={locale} messages={messages}>
      <SapilCopyProvider messages={sapil}>
        <div dir={dir(locale)}>{ui}</div>
      </SapilCopyProvider>
    </ShopLocaleProvider>,
  );
}

/** A row's value by its name, without the invisible direction marks RTL pages add. */
function value(name: string): HTMLElement {
  const term = screen.getByText(name, { selector: "dt" });
  const dd = term.nextElementSibling as HTMLElement;
  expect(dd.tagName).toBe("DD");
  return dd;
}
const text = (element: HTMLElement) => withoutBidiIsolates(element.textContent ?? "").replace(/[\u202f\u00a0]/g, " ");

describe("ProductMoreDetails (UAE-G1145)", () => {
  it("no fields: nothing at all, not even a heading", async () => {
    const { container } = await inLanguage(
      "en",
      <>
        <ShopBlock fields={[]} />
        <ShopCollectionMoreDetails fields={[]} />
        <CollectionMoreDetails fields={[]} />
      </>,
    );
    expect(container.querySelector("div")!.innerHTML).toBe("");
  });

  it("draws every display kind in English", async () => {
    await inLanguage("en", <ShopBlock fields={FIELDS} />);
    expect(text(value("Longevity (hours)"))).toBe("8");
    expect(text(value("Net weight"))).toBe("1,250.5 g");
    expect(text(value("Vegan"))).toBe("Yes");
    expect(text(value("Refillable"))).toBe("No");
    expect(text(value("Launched"))).toBe("5 March 2026");
    expect(within(value("Launched")).getByText("5 March 2026").closest("time")).toHaveAttribute("dateTime", "2026-03-05");
    // The market's time zone (Dubai, +4): the next day, half past midnight.
    expect(text(value("Back in stock"))).toMatch(/^20 December 2026.*00:30$/);
    expect(text(value("Seasons"))).toBe("Spring, Summer");
  });

  it("links: another site opens in a new tab and says so; site paths and references stay in the market's path", async () => {
    await inLanguage("fr", <ShopBlock fields={FIELDS} />);
    const external = within(value("Care guide")).getByRole("link");
    expect(external).toHaveAttribute("href", "https://care.example.com/guide");
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");
    expect(external).toHaveAttribute("data-external");
    expect(external.textContent).toContain("(s’ouvre dans un nouvel onglet)");
    expect(external.querySelector("bdi")).toHaveAttribute("dir", "ltr");

    const local = within(value("Our story")).getByRole("link");
    expect(local).not.toHaveAttribute("target");
    expect(local.getAttribute("href")).toBe("/fr/pages/our-story");

    expect(within(value("Pairs with")).getByRole("link", { name: "Gharam" })).toHaveAttribute("href", "/fr/products/gharam");
    const range = within(value("In the range")).getAllByRole("link");
    expect(range.map((a) => a.getAttribute("href"))).toEqual(["/fr/collections/oud", "/fr/products/layali"]);
  });

  it("files: pictures sized, described and lazy; other files as a link by name", async () => {
    await inLanguage("en", <ShopBlock fields={FIELDS} />);
    const box = within(value("Gift box")).getByRole("img", { name: "The gift box" });
    expect(box).toHaveAttribute("loading", "lazy");
    expect(box).toHaveAttribute("width", "160");
    expect(box).toHaveAttribute("height", "80");

    const photos = within(value("Photos")).getAllByRole("img");
    // No alt of its own: the field's name describes it.
    expect(photos.map((img) => img.getAttribute("alt"))).toEqual(["Photos", "Back"]);
    expect(photos[1]).toHaveAttribute("width", "80");
    expect(photos[1]).toHaveAttribute("height", "160");
    expect(value("Photos").querySelector("ul")).toHaveClass(SHOP_MORE_DETAILS_CLASSES.images);

    const leaflet = within(value("Leaflet")).getByRole("link");
    expect(leaflet).toHaveAttribute("href", "/catalog/media/leaflet.pdf");
    expect(leaflet.textContent).toBe("leaflet.pdf");
  });

  it("Arabic: right to left, the page's own words, Latin digits, the arrow mirrored", async () => {
    const { container } = await inLanguage("ar", <ShopBlock fields={FIELDS} />);
    expect(container.firstElementChild).toHaveAttribute("dir", "rtl");
    expect(text(value("Vegan"))).toBe("نعم");
    expect(text(value("Refillable"))).toBe("لا");
    expect(text(value("Net weight"))).toMatch(/^1,250\.5 غ$/);
    expect(text(value("Launched"))).toMatch(/5.*مارس.*2026/);
    expect(text(value("Seasons"))).toContain("و");
    expect(value("Care guide").textContent).toContain("(يفتح في نافذة جديدة)");
    expect(value("Care guide").querySelector('[aria-hidden="true"]')).toHaveClass("rtl:-scale-x-100");
    // An address reads left to right inside the Arabic text.
    expect(value("Care guide").querySelector("bdi")).toHaveAttribute("dir", "ltr");
  });

  it("French: the language's numbers, dates and words", async () => {
    await inLanguage("fr", <ShopBlock fields={FIELDS} />);
    expect(text(value("Net weight"))).toBe("1 250,5 g");
    expect(text(value("Vegan"))).toBe("Oui");
    expect(text(value("Launched"))).toBe("5 mars 2026");
    expect(text(value("Seasons"))).toBe("Spring et Summer");
  });

  it("a long value wraps instead of pushing its name off the row", async () => {
    const long = "Bergamot ".repeat(40).trim();
    const url = `https://example.com/${"very-long-segment/".repeat(12)}`;
    await inLanguage("en", (
      <ShopBlock
        fields={[
          field("story", "Story", { kind: "text", text: long }),
          field("link", "Link", { kind: "url", url }),
        ]}
      />
    ));
    expect(value("Story")).toHaveTextContent(long);
    for (const name of ["Story", "Link"]) {
      expect(value(name).className).toContain("[overflow-wrap:anywhere]");
      expect(value(name).className).toContain("min-w-0");
    }
  });

  it("Swiss Arabian: the Details tab's rows; Sapil: its details card's rows and words", async () => {
    await inLanguage("ar", (
      <>
        <section data-testid="sa">
          <ShopCollectionMoreDetails fields={FIELDS.slice(0, 3)} />
        </section>
        <section data-testid="sapil">
          <CollectionMoreDetails fields={FIELDS.slice(0, 3)} />
          <SapilRows fields={[field("x", "X", { kind: "boolean", value: false })]} />
        </section>
      </>
    ));
    const sa = screen.getByTestId("sa");
    expect(within(sa).getByRole("heading", { level: 2 })).toHaveTextContent("تفاصيل إضافية");
    expect(sa.querySelector("dl")).toHaveClass(...SHOP_MORE_DETAILS_CLASSES.list.split(" "));
    expect(sa.querySelector("dl > div")).toHaveClass(...SHOP_MORE_DETAILS_CLASSES.row.split(" "));

    const sapil = screen.getByTestId("sapil");
    expect(within(sapil).getByRole("heading", { level: 2 })).toHaveTextContent("تفاصيل إضافية");
    expect(sapil.querySelector("dl")).toHaveClass(...SAPIL_MORE_DETAILS_CLASSES.list.split(" "));
    expect(sapil.querySelector("dl > div")).toHaveClass(...SAPIL_MORE_DETAILS_CLASSES.row.split(" "));
    expect(text(within(sapil).getAllByText("X", { selector: "dt" })[0]!.nextElementSibling as HTMLElement)).toBe("لا");
  });

  it("Sapil in English and French: its own words", async () => {
    const { unmount } = await inLanguage("en", <SapilRows fields={FIELDS.slice(1, 3)} />);
    expect(text(value("Vegan"))).toBe("Yes");
    expect(text(value("Net weight"))).toBe("1,250.5 g");
    unmount();
    await inLanguage("fr", <SapilRows fields={FIELDS.slice(1, 3)} />);
    expect(text(value("Vegan"))).toBe("Oui");
    expect(text(value("Net weight"))).toBe("1 250,5 g");
  });
});
