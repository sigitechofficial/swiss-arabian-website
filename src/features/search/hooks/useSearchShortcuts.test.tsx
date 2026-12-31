// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useSearchShortcuts } from "./useSearchShortcuts";

const menu = vi.hoisted(() => ({ items: [] as unknown[] }));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "m" }) }));
vi.mock("@/features/navigation", async () => ({
  ...(await vi.importActual<object>("@/features/navigation/utils/toChromeNav")),
  useNavigation: () => ({ chromeItems: menu.items }),
}));

const hrefs = () => renderHook(() => useSearchShortcuts()).result.current.map((item) => item.href);

describe("search shortcuts (BUG-049)", () => {
  it("gift sets open the market's own collection, from its menu", () => {
    menu.items = [{ type: "link", label: "Giftsets", href: "/collections/giftsets-gifts" }];
    expect(hrefs()).toContain("/collections/giftsets-gifts");
  });

  it("a market without gift sets has no such shortcut, never a broken address", () => {
    menu.items = [{ type: "link", label: "Oud", href: "/collections/oud" }];
    expect(hrefs()).toEqual(["/search?q=oud", "/collections/best-sellers", "/collections/new-launches"]);
  });
});
