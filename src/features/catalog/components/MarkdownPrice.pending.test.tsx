import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => (key === "price.pending" ? "Getting your price…" : key) }));

import { DisplayPriceText } from "./MarkdownPrice";

// One price from product page to bag (2026-12-19): the product page said 40.00 on load while the
// bag charged 32.00. A pending price is a quiet slot of the price's size: no amount to see or hear.
describe("a pending display price on screen", () => {
  it("shows no amount and tells screen readers the price is coming", () => {
    const { container } = render(
      <DisplayPriceText price={{ now: 40, was: null, percentOff: null, currency: "AED", source: "list", pending: true }} />,
    );
    const slot = container.querySelector('[data-display-price="pending"]') as HTMLElement;
    expect(slot.getAttribute("aria-busy")).toBe("true");
    const sized = slot.querySelector("bdi") as HTMLElement;
    expect(sized.getAttribute("aria-hidden")).toBe("true");
    expect(sized.className).toContain("invisible");
    expect(slot.querySelector(".sr-only")?.textContent).toBe("Getting your price…");
    expect(container.querySelector("s")).toBeNull();
  });
});
