import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import ar from "@/messages/ar.json";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ProductSummary } from "../types/product";
import { CardFactsLine } from "./CardFactsLine";

vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => ({
  useProductDisplayPrice: (product: ProductSummary) => ({ now: product.price, currency: product.currency }),
}));

const bottle = (id: string, formatLabel: string | null, price = 100) =>
  ({ id, slug: id, title: "SHAGHAF OUD", price, currency: "AED", formatLabel, targetGender: "UNISEX" }) as ProductSummary;
const none = { choices: [], choose: () => {} };

/** Owner, 2026-12-28: "above the add button ... edp/sex/ml, and if more sizes available show me for that as well". */
describe("the line above a phone card's Add button", () => {
  it("says the type, who it is for and the size, with nothing to press", () => {
    const { container } = render(<CardFactsLine product={bottle("p75", "EDP - 75ML")} bottles={none} />);
    expect(container).toHaveTextContent("EDP · Unisex · 75ML");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("writes the size as the page's language does, also out of a format with words of its own", () => {
    const { container } = render(
      <ShopLocaleProvider locale="ar" messages={ar}>
        <CardFactsLine product={bottle("vetiver", "EDP - For Men - 100ML")} bottles={none} />
      </ShopLocaleProvider>,
    );
    expect(container).toHaveTextContent("100 مل");
    expect(container).not.toHaveTextContent("100ML");
  });

  it("draws nothing for a product without any of them", () => {
    const { container } = render(<CardFactsLine product={{ ...bottle("tong", null), targetGender: null }} bottles={none} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("says which bottle is the oil when the types differ", () => {
    const choices = [
      { product: bottle("p75", "EDP - 75ML"), label: "EDP 75ML" },
      { product: bottle("p12", "12ML", 110), label: "CPO 12ML" },
    ];
    const { container } = render(<CardFactsLine product={choices[1].product} bottles={{ choices, choose: () => {} }} />);
    expect(container).toHaveTextContent("CPO · Unisex · 12ML");
    fireEvent.click(screen.getByRole("button", { name: "Bottles and sizes: 12ML" }));
    expect(screen.getByRole("button", { name: /^75ML ?EDP/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^12ML ?CPO/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("follows the label the product page shows when the product's format says another type", () => {
    const choices = [
      { product: bottle("p50", "EDP - 50ML", 200), label: "Extrait 50ML" },
      { product: bottle("p12", "CPO - 12ML", 120), label: "CPO 12ML" },
    ];
    const { container } = render(<CardFactsLine product={choices[0].product} bottles={{ choices, choose: () => {} }} />);
    expect(container).toHaveTextContent("Extrait · Unisex · 50ML");
    fireEvent.click(screen.getByRole("button", { name: "Bottles and sizes: 50ML" }));
    expect(screen.getByRole("button", { name: /^50ML ?Extrait/ })).toBeInTheDocument();
  });

  it("opens the sizes on a press, chooses one and closes; Escape closes too", () => {
    const small = bottle("p25", "EDP - 25ML", 80);
    const large = bottle("p75", "EDP - 75ML", 240);
    const choose = vi.fn();
    const choices = [small, large].map((product) => ({ product, label: product.formatLabel!.replace(" - ", " ") }));
    render(<CardFactsLine product={large} bottles={{ choices, choose }} />);
    const size = screen.getByRole("button", { name: "Bottles and sizes: 75ML" });
    fireEvent.click(size);
    expect(size).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /^75ML/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /^25ML/ }));
    expect(choose).toHaveBeenCalledWith("p25");
    expect(screen.queryByRole("group")).toBeNull();
    fireEvent.click(size);
    fireEvent.keyDown(screen.getByRole("group"), { key: "Escape" });
    expect(screen.queryByRole("group")).toBeNull();
    expect(size).toHaveFocus();
  });
});

/** Owner, 2026-12-29: the line on laptop cards too; their sizes are chosen on hover (CardBottles). */
describe("the line on a laptop card", () => {
  it("shows the size as a word, and the button to phones only", () => {
    const choices = [bottle("p25", "EDP - 25ML"), bottle("p75", "EDP - 75ML")].map((product) => ({ product, label: product.formatLabel!.replace(" - ", " ") }));
    const { container } = render(<CardFactsLine product={choices[1].product} bottles={{ choices, choose: () => {} }} />);
    expect(screen.getByRole("button", { name: "Bottles and sizes: 75ML" })).toHaveClass("min-[768px]:hidden");
    expect(container.querySelector("p > bdi")).toHaveClass("hidden", "min-[768px]:inline");
  });
});
