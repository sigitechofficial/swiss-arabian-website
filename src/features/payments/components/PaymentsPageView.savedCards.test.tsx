import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api/apiError";
import { confirmTestMarket, resetTestMarket } from "@/features/subscriptions/testing/subscriptionMarket";
import { PaymentsPageView } from "./PaymentsPageView";

const state = vi.hoisted(() => ({ subscriptions: true }));
const api = vi.hoisted(() => ({ listPaymentInstruments: vi.fn(), removePaymentInstrument: vi.fn() }));

vi.mock("@/features/subscriptions/api/paymentInstrument.api", () => api);
vi.mock("@/lib/brand/features", () => ({
  brandFeatureEnabled: (feature: string) => (feature === "subscriptions" ? state.subscriptions : true),
}));
vi.mock("@/features/account/components/AccountPageShell", () => ({
  AccountPageShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock("@/features/account/components/AccountPageTitle", () => ({
  AccountPageTitle: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
vi.mock("../hooks/usePaymentHistory", () => ({
  orderNeedsPaying: () => false,
  usePaymentHistory: () => ({ query: { isPending: true }, filter: "all", setFilter: () => undefined, rows: [] }),
}));
vi.mock("@/lib/storefront/MarketTimeZoneProvider", () => ({ useMarketTimeZone: () => "Asia/Dubai" }));
vi.mock("@/lib/site/SiteIntegrationsProvider", () => ({
  useSiteIntegrations: () => ({
    paymentBadgeGroups: { cards: ["VISA"], wallets: [], payLater: [], cashOnDelivery: false },
    paymentBadgeNames: { VISA: "Visa" },
  }),
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const card = {
  id: "inst-1",
  status: "ACTIVE",
  providerCode: "stripe",
  cardBrand: "visa",
  cardBrandName: "Visa",
  last4: "4242",
  expiryMonth: 12,
  expiryYear: 2030,
  isDefault: true,
  createdAt: "2026-10-01T00:00:00.000Z",
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <PaymentsPageView />
    </QueryClientProvider>,
  );
}

/** UAE-G1264: "No saved cards" only when the shopper has none (found 2026-12-21 below 11 cards). */
describe("Payments page: saved cards and the 'No saved cards' panel agree", () => {
  beforeEach(() => {
    state.subscriptions = true;
    api.listPaymentInstruments.mockReset();
    confirmTestMarket();
  });
  afterEach(() => {
    cleanup();
    resetTestMarket();
  });

  it("with saved cards: the list and the checkout note, never 'No saved cards'", async () => {
    api.listPaymentInstruments.mockResolvedValue([card]);
    renderPage();
    expect(await screen.findByRole("button", { name: "Remove card ending 4242" })).toBeInTheDocument();
    expect(
      screen.getByText("These cards pay your subscriptions. At checkout you enter your card each time."),
    ).toBeInTheDocument();
    expect(screen.queryByText("No saved cards")).toBeNull();
    expect(screen.queryByText("+ Add card · Coming soon")).toBeNull();
  });

  it("with none (or only revoked ones): the panel", async () => {
    api.listPaymentInstruments.mockResolvedValue([{ ...card, status: "REVOKED" }]);
    renderPage();
    expect(await screen.findByText("No saved cards")).toBeInTheDocument();
  });

  it("while the cards load: neither the panel nor the note", () => {
    api.listPaymentInstruments.mockReturnValue(new Promise(() => undefined));
    renderPage();
    expect(screen.queryByText("No saved cards")).toBeNull();
    expect(screen.queryByText(/These cards pay your subscriptions/)).toBeNull();
  });

  it("when the cards could not be read: the error with retry, no 'No saved cards'", async () => {
    api.listPaymentInstruments.mockRejectedValue(new ApiClientError(503, { code: "SHOP_UNREACHABLE" }));
    renderPage();
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.queryByText("No saved cards")).toBeNull();
  });

  it("a brand without subscriptions: the panel, and no request for cards", async () => {
    state.subscriptions = false;
    renderPage();
    expect(await screen.findByText("No saved cards")).toBeInTheDocument();
    expect(api.listPaymentInstruments).not.toHaveBeenCalled();
  });
});
