import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api/apiError";
import { SavedCardsSection } from "./SavedCardsSection";
import { confirmTestMarket, resetTestMarket } from "../testing/subscriptionMarket";

const api = vi.hoisted(() => ({
  listPaymentInstruments: vi.fn(),
  removePaymentInstrument: vi.fn(),
}));

vi.mock("../api/paymentInstrument.api", () => api);
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const card = {
  id: "inst-1",
  status: "ACTIVE",
  providerCode: "stripe",
  cardBrand: "visa",
  last4: "4242",
  expiryMonth: 12,
  expiryYear: 2030,
  isDefault: true,
  createdAt: "2026-10-01T00:00:00.000Z",
};

function renderSection() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SavedCardsSection />
    </QueryClientProvider>,
  );
}

describe("saved cards", () => {
  beforeEach(() => {
    api.listPaymentInstruments.mockReset();
    api.removePaymentInstrument.mockReset();
    api.listPaymentInstruments.mockResolvedValue([card]);
    confirmTestMarket();
  });

  afterEach(() => {
    cleanup();
    resetTestMarket();
  });

  it("removes a card for the address's market", async () => {
    api.removePaymentInstrument.mockResolvedValue({});
    renderSection();
    fireEvent.click(await screen.findByRole("button", { name: "Remove card ending 4242" }));
    await waitFor(() => expect(api.removePaymentInstrument).toHaveBeenCalledWith("inst-1", "UAE"));
    await waitFor(() => expect(api.listPaymentInstruments).toHaveBeenCalledTimes(2));
  });

  it("explains PAYMENT_INSTRUMENT_IN_USE and links to the subscription that uses the card", async () => {
    api.removePaymentInstrument.mockRejectedValue(
      new ApiClientError(409, { code: "PAYMENT_INSTRUMENT_IN_USE", message: "In use." }, undefined, { subscriptionIds: ["sub-7"] }),
    );
    renderSection();
    fireEvent.click(await screen.findByRole("button", { name: "Remove card ending 4242" }));
    expect(
      await screen.findByText("This card pays for a subscription. Change the card on the subscription first, then remove it here."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the subscription" })).toHaveAttribute("href", "/account/subscription/sub-7");
    // The card scheme by its own name, not the provider code ("visa").
    expect(screen.getByText("Visa")).toBeInTheDocument();
  });

  it("writes the card's name and number as two isolated parts, the number left to right (UAE-G1303)", async () => {
    renderSection();
    const name = await screen.findByText("Visa");
    const number = screen.getByText("•••• 4242");
    // Arabic pages read "4242Visa ••••" when the number took the page's direction and no gap.
    expect(name.tagName).toBe("BDI");
    expect(number.tagName).toBe("BDI");
    expect(number).toHaveAttribute("dir", "ltr");
    expect(name.parentElement).toBe(number.parentElement);
    expect(name.parentElement).toHaveClass("gap-x-2");
  });

  it("shows a load failure with retry instead of 'no cards'", async () => {
    api.listPaymentInstruments.mockRejectedValue(new ApiClientError(503, { code: "SHOP_UNREACHABLE" }));
    renderSection();
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
