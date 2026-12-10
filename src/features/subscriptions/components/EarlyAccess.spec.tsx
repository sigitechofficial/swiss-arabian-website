import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useProductSource } from "@/features/catalog/hooks/productSource";
import { ApiClientError } from "@/lib/api/apiError";

import { EarlyAccessGate } from "./EarlyAccessGate";
import { SubscriberBenefitsCard } from "./SubscriberBenefitsPanel";

const api = vi.hoisted(() => ({
  getMyEarlyAccess: vi.fn(),
  getEarlyAccessProduct: vi.fn(),
}));
vi.mock("../api/subscription.api", () => api);
vi.mock("../hooks/useSubscriptionContext", () => ({
  useSubscriptionMarket: () => ({ status: "ready", market: { zoneCode: "URD1" } }),
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

function withQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const launch = { launchId: "l1", publicAt: "2026-12-20T06:00:00.000Z", earlyAccessFrom: "2026-12-17T06:00:00.000Z" };

describe("early access on the benefits card", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("says how many days ahead, and lists the launches open now with their early-access page", async () => {
    api.getMyEarlyAccess.mockResolvedValue([{ ...launch, product: { slug: "oud-noir", title: "Oud Noir" } }]);
    withQuery(
      <SubscriberBenefitsCard
        view={{
          zoneCode: "URD1",
          subscriber: { isSubscriber: true, status: "ACTIVE", plans: [], since: null },
          benefits: [{ benefit: "EARLY_ACCESS", terms: { windowDays: 3 } }],
        }}
        signupsOpen
      />,
    );
    expect(screen.getByText("Shop new launches up to 3 days before everyone else.")).toBeTruthy();
    const link = await screen.findByText("Oud Noir");
    expect(link.closest("a")?.getAttribute("href")).toContain("/early-access/oud-noir");
    expect(screen.getByText(/On sale to everyone on/)).toBeTruthy();
    expect(api.getMyEarlyAccess).toHaveBeenCalledWith("URD1", expect.any(String));
  });

  it("a non-subscriber sees the benefit, never the launches", () => {
    withQuery(
      <SubscriberBenefitsCard
        view={{
          zoneCode: "URD1",
          subscriber: { isSubscriber: false, status: "NONE", plans: [], since: null },
          benefits: [{ benefit: "EARLY_ACCESS", terms: { windowDays: 1 } }],
        }}
        signupsOpen
      />,
    );
    expect(screen.getByText("Shop new launches up to 1 day before everyone else.")).toBeTruthy();
    expect(api.getMyEarlyAccess).not.toHaveBeenCalled();
  });
});

function SourceProbe() {
  const source = useProductSource();
  return <p data-testid="probe">{source ? source.key : "public"}</p>;
}

describe("early-access product page", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows the product from the signed-in early-access source, with the public date", async () => {
    api.getEarlyAccessProduct.mockResolvedValue({ slug: "oud-noir", title: "Oud Noir", earlyAccess: launch });
    withQuery(
      <EarlyAccessGate slug="oud-noir">
        <SourceProbe />
      </EarlyAccessGate>,
    );
    expect((await screen.findByTestId("probe")).textContent).toMatch(/^early-access:/);
    expect(screen.getByTestId("early-access-banner").textContent).toContain("goes on sale to everyone on");
    expect(api.getEarlyAccessProduct).toHaveBeenCalledWith("oud-noir", "URD1", expect.any(String));
  });

  it("tells everyone else it is not open to them, with the product page and their subscription", async () => {
    api.getEarlyAccessProduct.mockRejectedValue(new ApiClientError(404, { code: "EARLY_ACCESS_NOT_OPEN" }));
    withQuery(
      <EarlyAccessGate slug="oud-noir">
        <SourceProbe />
      </EarlyAccessGate>,
    );
    expect(await screen.findByTestId("early-access-not-open")).toBeTruthy();
    expect(screen.queryByTestId("probe")).toBeNull();
    expect(screen.getByText("Go to the product page").closest("a")?.getAttribute("href")).toContain("/products/oud-noir");
  });
});
