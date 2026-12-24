import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CheckoutSessionResponse, CheckoutStoreCredit } from "@/features/checkout/types/checkout";
import { ApiClientError } from "@/lib/api/apiError";

const setCheckoutStoreCredit = vi.hoisted(() => vi.fn());
vi.mock("@/features/checkout/api/checkout.service", () => ({ setCheckoutStoreCredit }));
const getMyStoreCredit = vi.hoisted(() => vi.fn());
vi.mock("../api/storeCredit.service", () => ({ getMyStoreCredit }));
vi.mock("@/lib/storefront/MarketTimeZoneProvider", () => ({ useMarketTimeZone: () => "America/New_York" }));

import { StoreCreditOption } from "./StoreCreditOption";
import { StoreCreditPanel } from "./StoreCreditPanel";

function show(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
}

const session = (storeCredit?: CheckoutStoreCredit | null) =>
  ({ checkoutSessionId: "cs-1", currency: "AED", storeCredit }) as unknown as CheckoutSessionResponse;

beforeEach(() => {
  setCheckoutStoreCredit.mockReset();
  getMyStoreCredit.mockReset();
});

describe("StoreCreditOption (checkout)", () => {
  it("shows nothing when there is no store credit to use, or the server does not know it", () => {
    for (const credit of [null, undefined]) {
      const { container, unmount } = show(
        <StoreCreditOption session={session(credit)} applied={0} onCheckoutSession={vi.fn()} />,
      );
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
  });

  it("asks the server to use it, and hands the new totals to checkout", async () => {
    const next = session({ available: "80.00", selected: true, refusal: null });
    setCheckoutStoreCredit.mockResolvedValue(next);
    const adopt = vi.fn();
    show(
      <StoreCreditOption
        session={session({ available: "80.00", selected: false, refusal: null })}
        applied={0}
        onCheckoutSession={adopt}
      />,
    );
    expect(screen.getByText(/only what this order needs/)).toBeInTheDocument();
    expect(screen.getByText(/80\.00/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Apply store credit/ }));
    await waitFor(() => expect(adopt).toHaveBeenCalledWith(next));
    expect(setCheckoutStoreCredit).toHaveBeenCalledWith("cs-1", true);
  });

  it("says how much of it pays for the order, and can be taken off again", async () => {
    setCheckoutStoreCredit.mockResolvedValue(session(null));
    show(
      <StoreCreditOption
        session={session({ available: "80.00", selected: true, refusal: null })}
        applied={50}
        onCheckoutSession={vi.fn()}
      />,
    );
    expect(screen.getByText(/50\.00.* of your .*80\.00.* pays for this order/)).toBeInTheDocument();
    const box = screen.getByRole("checkbox");
    expect(box).toBeChecked();
    fireEvent.click(box);
    await waitFor(() => expect(setCheckoutStoreCredit).toHaveBeenCalledWith("cs-1", false));
  });

  it("a bag with a gift card in it: off, with the reason", () => {
    show(
      <StoreCreditOption
        session={session({ available: "80.00", selected: true, refusal: "GIFT_CARD_IN_BAG" })}
        applied={0}
        onCheckoutSession={vi.fn()}
      />,
    );
    expect(screen.getByRole("checkbox")).toBeDisabled();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByText(/can’t be used to buy a gift card/)).toBeInTheDocument();
  });

  it("a refusal is shown in the server's words", async () => {
    setCheckoutStoreCredit.mockRejectedValue(
      new ApiClientError(409, { message: "Your store credit can’t be used now.", code: "STORE_CREDIT_NOT_AVAILABLE" }),
    );
    show(
      <StoreCreditOption
        session={session({ available: "80.00", selected: false, refusal: null })}
        applied={0}
        onCheckoutSession={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("checkbox"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Your store credit can’t be used now.");
  });
});

describe("StoreCreditPanel (My Account)", () => {
  it("with nothing left, the history stays and it no longer says where to use it", async () => {
    getMyStoreCredit.mockResolvedValue({
      accounts: [
        {
          marketCode: "UAE",
          marketName: "United Arab Emirates",
          currencyCode: "AED",
          timeZone: "Asia/Dubai",
          balance: "0.00",
          expiring: [],
          movements: [
            { id: "m1", event: "ORDER_PAYMENT", amount: "-80.00", orderNumber: "UAE-1", createdAt: "2027-01-02T10:00:00.000Z" },
          ],
        },
      ],
    });
    show(<StoreCreditPanel />);
    expect(await screen.findByText("Used on order UAE-1")).toBeInTheDocument();
    expect(screen.queryByText(/checkout in/)).toBeNull();
  });

  it("is not on the page for a shopper who never had any", async () => {
    getMyStoreCredit.mockResolvedValue({ accounts: [] });
    const { container } = show(<StoreCreditPanel />);
    await waitFor(() => expect(getMyStoreCredit).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the balance, its last day in the market's time zone, and what happened", async () => {
    getMyStoreCredit.mockResolvedValue({
      accounts: [
        {
          marketCode: "UAE",
          marketName: "United Arab Emirates",
          currencyCode: "AED",
          timeZone: "Asia/Dubai",
          balance: "80.00",
          // The end of 31 January in Dubai: still 31 January there, whatever market is open.
          expiring: [{ amount: "30.00", expiresAt: "2027-01-31T19:59:59.999Z" }],
          movements: [
            { id: "m2", event: "ORDER_PAYMENT", amount: "-20.00", orderNumber: "UAE-1", createdAt: "2027-01-02T21:00:00.000Z" },
            { id: "m1", event: "ADJUSTMENT", amount: "100.00", orderNumber: null, createdAt: "2027-01-01T10:00:00.000Z" },
          ],
        },
      ],
    });
    show(<StoreCreditPanel />);
    expect(await screen.findByRole("heading", { name: "Store credit" })).toBeInTheDocument();
    expect(screen.getByText(/30\.00.* can be used until .*31/)).toBeInTheDocument();
    expect(screen.getByText(/checkout in United Arab Emirates/)).toBeInTheDocument();
    expect(screen.getByText("Used on order UAE-1")).toBeInTheDocument();
    expect(screen.getByText("Added by our team")).toBeInTheDocument();
    expect(screen.getByText(/^−.*20\.00/)).toBeInTheDocument();
    // 21:00 UTC on 2 January is already 3 January in Dubai.
    expect(screen.getByText(/Jan 3|3 Jan/)).toBeInTheDocument();
  });
});
