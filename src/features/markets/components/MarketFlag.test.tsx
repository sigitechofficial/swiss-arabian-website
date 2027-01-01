import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TopbarMenu } from "@/components/layout/TopbarMenu";
import { SapilHeaderPicker } from "@/brands/sapil/components/shell/SapilMarketMenu";
import { MarketFlag } from "./MarketFlag";

vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({}) }));
vi.mock("@/hooks/useLanguageSwitch", () => ({ useLanguageSwitch: () => ({}) }));

const global = { id: "GLOBAL", label: "International", countryCode: "US", manyCountries: true };
const uae = { id: "URD1", label: "UAE", countryCode: "AE", flag: "🇦🇪" };

/** 889: a market of many countries has no flag of its nominal country. */
describe("the picture beside a market's name", () => {
  it("is its country's flag, or a globe for a market of many countries", () => {
    const { container, rerender } = render(<MarketFlag market={uae} width={20} height={14} />);
    expect(container.querySelector("img")?.getAttribute("src")).toContain("ae.svg");
    rerender(<MarketFlag market={global} width={20} height={14} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[data-market-globe]")).toHaveAttribute("aria-hidden", "true");
    rerender(<MarketFlag market={{}} width={20} height={14} />);
    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ["Swiss Arabian", TopbarMenu, {}],
    ["Sapil", SapilHeaderPicker, { withFlags: true }],
  ] as const)("stands beside the name a screen reader reads, in the header of %s", (_brand, Menu, extra) => {
    const { container } = render(<Menu label="Ship to" value="GLOBAL" options={[uae, global]} onChange={vi.fn()} {...extra} />);
    expect(screen.getByRole("combobox", { name: "Ship to" })).toHaveTextContent("International");
    expect(container.querySelector("[data-market-globe]")).not.toBeNull();
  });
});
