import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const apiPost = vi.fn();
let pathname = "/";
let marketId: string | null = "URD1";
let firstPage = "";

vi.mock("@/lib/api/apiClient", () => ({ apiPost: (...args: unknown[]) => apiPost(...args) }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId }) }));

import { NotFoundMarker } from "./NotFoundMarker";

const sent = () => apiPost.mock.calls.map(([, body]) => body);

describe("a visitor sees \"not found\": the staff's list hears of it (UAE-G1654)", () => {
  beforeEach(() => {
    apiPost.mockReset().mockResolvedValue({});
    marketId = "URD1";
    firstPage = window.location.href;
    vi.spyOn(performance, "getEntriesByType").mockImplementation(
      () => [{ name: firstPage }] as unknown as PerformanceEntryList,
    );
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("sends the address without the market segment and the other website's name, once", () => {
    vi.spyOn(document, "referrer", "get").mockReturnValue("https://l.instagram.com/?u=someone");
    pathname = "/~URD1/ar/pages/old-offer";
    const view = render(<NotFoundMarker />);
    view.unmount();
    render(<NotFoundMarker />);
    expect(sent()).toEqual([{ path: "/ar/pages/old-offer", zoneCode: "URD1", source: "l.instagram.com" }]);
    expect(apiPost.mock.calls[0][2]).toMatchObject({ skipAuth: true, keepalive: true });
  });

  it("calls a link within the shop our own, and says nothing when the browser does not", () => {
    vi.spyOn(document, "referrer", "get").mockReturnValue("https://google.com/");
    firstPage = `${window.location.origin}/another-first-page`;
    pathname = "/products/gone";
    render(<NotFoundMarker />);
    firstPage = window.location.href;
    vi.spyOn(document, "referrer", "get").mockReturnValue("");
    pathname = "/products/gone-too";
    render(<NotFoundMarker />);
    expect(sent()).toEqual([
      { path: "/products/gone", zoneCode: "URD1", source: "own" },
      { path: "/products/gone-too", zoneCode: "URD1" },
    ]);
  });

  it("waits for the market, and a failed call never reaches the page", async () => {
    marketId = null;
    pathname = "/pages/x";
    const view = render(<NotFoundMarker />);
    expect(apiPost).not.toHaveBeenCalled();
    marketId = "QTR";
    apiPost.mockRejectedValue(new Error("offline"));
    view.rerender(<NotFoundMarker />);
    await Promise.resolve();
    expect(apiPost).toHaveBeenCalledTimes(1);
  });
});
