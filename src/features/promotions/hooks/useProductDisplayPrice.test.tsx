import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyDiscovery, type PromotionDiscovery } from "../types/discovery";
import { primeProductPromoPrices, useProductDisplayPrice } from "./useProductDisplayPrice";
import { PROMO_ANSWER_TIMEOUT_MS } from "../api/discovery.service";
import { usePromotionDiscovery } from "./usePromotionDiscovery";

const api = vi.hoisted(() => ({
  calls: [] as string[][],
  promo: {} as Record<string, number>,
  fail: false,
  hang: false,
  /** Answer after this many ms (a slow server), else at once. */
  delayMs: 0,
  timeouts: [] as Array<[number, number]>,
}));
vi.mock("@/lib/analytics/siteEvents", () => ({
  trackPromoAnswerTimeout: (products: number, thresholdMs: number) => api.timeouts.push([products, thresholdMs]),
}));

vi.mock("../api/discovery.service", async (importActual) => ({
  ...(await importActual<typeof import("../api/discovery.service")>()),
  fetchPromotionDiscovery: async (ids: string[]) => {
    api.calls.push(ids);
    if (api.hang) return new Promise<never>(() => undefined);
    if (api.delayMs) await new Promise((resolve) => setTimeout(resolve, api.delayMs));
    if (api.fail) throw new Error("offline");
    return {
      ...emptyDiscovery(),
      productPromoPrices: ids.map((id) => ({ productId: id, price: null, promoPrice: api.promo[id] ?? null, campaignCode: null })),
    } as unknown as PromotionDiscovery;
  },
}));
const market = vi.hoisted(() => ({ zoneCode: "URD1" as string | null, resolution: "confirmed" as string }));
vi.mock("@/stores/useUiStore", () => ({
  useUiStore: (pick: (s: unknown) => unknown) =>
    pick({ catalogContext: market.zoneCode ? { zoneCode: market.zoneCode } : null, marketResolution: market.resolution }),
}));
vi.mock("@/stores/useAuthStore", () => ({ useAuthStore: (pick: (s: unknown) => unknown) => pick({ user: null }) }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));

function Price({ id, price = 180 }: { id: string; price?: number }) {
  const shown = useProductDisplayPrice({ id, price, currency: "AED", markdown: null });
  if (shown?.pending) return <span data-testid={id}>pending</span>;
  return <span data-testid={id}>{shown ? `${shown.now}${shown.was != null ? ` was ${shown.was}` : ""}` : "none"}</span>;
}

function wrap(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useProductDisplayPrice: each price asks for itself, one request per screen (D56)", () => {
  let client: QueryClient;
  beforeEach(() => {
    api.calls = [];
    api.promo = {};
    api.fail = false;
    api.hang = false;
    api.delayMs = 0;
    api.timeouts = [];
    market.zoneCode = "URD1";
    market.resolution = "confirmed";
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it("gathers every price on the screen into ONE discovery request and shows the shopper price", async () => {
    api.promo = { a: 162 };
    const Wrapper = wrap(client);
    render(
      <Wrapper>
        <Price id="a" />
        <Price id="b" />
        <Price id="c" />
      </Wrapper>,
    );
    await waitFor(() => expect(screen.getByTestId("a").textContent).toBe("162 was 180"));
    expect(screen.getByTestId("b").textContent).toBe("180");
    expect(api.calls).toEqual([["a", "b", "c"]]);
  });

  it("asks in chunks of the endpoint's 48 products", async () => {
    const ids = Array.from({ length: 50 }, (_, i) => `p${i}`);
    const Wrapper = wrap(client);
    render(
      <Wrapper>
        {ids.map((id) => (
          <Price key={id} id={id} />
        ))}
      </Wrapper>,
    );
    await waitFor(() => expect(api.calls.length).toBe(2));
    expect(api.calls.map((c) => c.length)).toEqual([48, 2]);
  });

  it("reuses an answer a list's discovery already gave (no second request)", async () => {
    primeProductPromoPrices(client, { zoneCode: "URD1", customerId: null, locale: "en" }, ["a"], {
      ...emptyDiscovery(),
      productPromoPrices: [{ productId: "a", price: 180, promoPrice: 150, campaignId: null, campaignCode: null }],
    } as unknown as PromotionDiscovery);
    const Wrapper = wrap(client);
    render(
      <Wrapper>
        <Price id="a" />
      </Wrapper>,
    );
    expect(screen.getByTestId("a").textContent).toBe("150 was 180");
    await new Promise((r) => setTimeout(r, 10));
    expect(api.calls).toEqual([]);
  });

  it("a list's own discovery request (its offer labels) also answers its cards' prices: one request in all", async () => {
    api.promo = { a: 162 };
    function List() {
      usePromotionDiscovery(["a", "b"]);
      return (
        <>
          <Price id="a" />
          <Price id="b" />
        </>
      );
    }
    const Wrapper = wrap(client);
    render(
      <Wrapper>
        <List />
      </Wrapper>,
    );
    await waitFor(() => expect(screen.getByTestId("a").textContent).toBe("162 was 180"));
    expect(api.calls).toEqual([["a", "b"]]);
  });

  it("asks nothing until the shop knows the shopper's market (the price is pending meanwhile)", async () => {
    market.zoneCode = null;
    api.promo = { a: 162 };
    const Wrapper = wrap(client);
    render(
      <Wrapper>
        <Price id="a" />
      </Wrapper>,
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(api.calls).toEqual([]);
    expect(screen.getByTestId("a").textContent).toBe("pending");
    market.zoneCode = "URD1";
  });

  it("shows the list price when the answer never comes, after the wait limit, not a placeholder for good (UAE-G1279)", async () => {
    api.hang = true;
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      // The app's own query defaults (retries on), not the test client's: the hook must not retry.
      const appClient = new QueryClient();
      const Wrapper = wrap(appClient);
      render(
        <Wrapper>
          <Price id="slow" />
        </Wrapper>,
      );
      await waitFor(() => expect(api.calls).toEqual([["slow"]]));
      expect(screen.getByTestId("slow").textContent).toBe("pending");
      await vi.advanceTimersByTimeAsync(PROMO_ANSWER_TIMEOUT_MS - 100);
      expect(screen.getByTestId("slow").textContent).toBe("pending");
      await vi.advanceTimersByTimeAsync(200);
      await waitFor(() => expect(screen.getByTestId("slow").textContent).toBe("180"));
      // No retry: one request; one storefront event for the batch.
      expect(api.calls).toEqual([["slow"]]);
      expect(api.timeouts).toEqual([[1, PROMO_ANSWER_TIMEOUT_MS]]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a slow answer: pending until the limit, then the list price; a page of prices sends one event and no retry storm", async () => {
    api.delayMs = PROMO_ANSWER_TIMEOUT_MS + 5_000;
    api.promo = { p1: 150 };
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const Wrapper = wrap(new QueryClient());
      render(
        <Wrapper>
          {["p1", "p2", "p3", "p4", "p5"].map((id) => (
            <Price key={id} id={id} />
          ))}
        </Wrapper>,
      );
      await waitFor(() => expect(api.calls.length).toBe(1));
      expect(screen.getByTestId("p1").textContent).toBe("pending");
      await vi.advanceTimersByTimeAsync(PROMO_ANSWER_TIMEOUT_MS + 100);
      await waitFor(() => expect(screen.getByTestId("p1").textContent).toBe("180"));
      expect(screen.getByTestId("p5").textContent).toBe("180");
      // The late answer changes nothing on this screen, and nothing is asked again.
      await vi.advanceTimersByTimeAsync(30_000);
      expect(screen.getByTestId("p1").textContent).toBe("180");
      expect(api.calls).toEqual([["p1", "p2", "p3", "p4", "p5"]]);
      expect(api.timeouts).toEqual([[5, PROMO_ANSWER_TIMEOUT_MS]]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a failed answer shows the list price at once, not after retries", async () => {
    api.fail = true;
    const Wrapper = wrap(new QueryClient());
    render(
      <Wrapper>
        <Price id="f" />
      </Wrapper>,
    );
    // Well inside the default retry back-off (1 + 2 + 4 s).
    await waitFor(() => expect(screen.getByTestId("f").textContent).toBe("180"), { timeout: 900 });
    expect(api.calls).toEqual([["f"]]);
    expect(api.timeouts).toEqual([]);
  });

  it("is pending while waiting, and shows the list price when the request fails (the bag still prices it)", async () => {
    api.fail = true;
    const Wrapper = wrap(client);
    render(
      <Wrapper>
        <Price id="a" />
      </Wrapper>,
    );
    expect(screen.getByTestId("a").textContent).toBe("pending");
    await waitFor(() => expect(api.calls.length).toBe(1));
    await waitFor(() => expect(screen.getByTestId("a").textContent).toBe("180"));
  });

  // One price from product page to bag (Azure dev 2026-12-18: the product page said 40.00 on load,
  // the bag charged 32.00): until this shopper's answer arrives the price is pending, never the list
  // price shown as the price.
  it("is pending, not the list price, until the shopper's answer arrives", async () => {
    api.promo = { a: 32 };
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const { fetchPromotionDiscovery } = await import("../api/discovery.service");
    const spy = vi.spyOn(await import("../api/discovery.service"), "fetchPromotionDiscovery");
    spy.mockImplementationOnce(async (ids: string[], locale: string) => {
      await gate;
      return fetchPromotionDiscovery(ids, locale);
    });
    const Wrapper = wrap(client);
    render(
      <Wrapper>
        <Price id="a" price={40} />
      </Wrapper>,
    );
    expect(screen.getByTestId("a").textContent).toBe("pending");
    release();
    await waitFor(() => expect(screen.getByTestId("a").textContent).toBe("32 was 40"));
    spy.mockRestore();
  });

  it("is pending while the market is not known, and settles on the list price when it cannot be", async () => {
    market.zoneCode = null;
    market.resolution = "pending";
    const Wrapper = wrap(client);
    const view = render(
      <Wrapper>
        <Price id="a" price={40} />
      </Wrapper>,
    );
    expect(screen.getByTestId("a").textContent).toBe("pending");
    market.resolution = "failed";
    view.rerender(
      <Wrapper>
        <Price id="a" price={40} />
      </Wrapper>,
    );
    expect(screen.getByTestId("a").textContent).toBe("40");
    expect(api.calls).toEqual([]);
  });
});
