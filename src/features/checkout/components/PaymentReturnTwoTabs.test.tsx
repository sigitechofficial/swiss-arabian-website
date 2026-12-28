import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const PAID_ORDER = "11111111-1111-4111-8111-111111111111";
const OTHER_TAB_ORDER = "22222222-2222-4222-8222-222222222222";

const state = vi.hoisted(() => ({
  params: new URLSearchParams(),
  replace: vi.fn(),
  poll: vi.fn(),
}));

vi.mock("next/navigation", () => {
  const router = { push: vi.fn(), replace: state.replace };
  return { useSearchParams: () => state.params, usePathname: () => "/payments/telr/return", useRouter: () => router };
});
vi.mock("../api/orders.service", () => ({
  pollUntilPaymentSettles: state.poll,
  getPaymentStatus: vi.fn(),
  isPaidStatus: (status: string) => status === "PAID",
}));

import { storeOrderId } from "../utils/checkoutSession";
import { AmwalReturnView } from "./AmwalReturnView";
import { TabbyReturnView } from "./TabbyReturnView";
import { TamaraReturnView } from "./TamaraReturnView";
import { TelrReturnView } from "./TelrReturnView";

const link = (query: string) => {
  state.params = new URLSearchParams(query);
};

beforeEach(() => {
  window.localStorage.clear();
  state.replace.mockReset();
  state.poll.mockReset();
  // The browser remembers one order for all its tabs: here the one placed last, in the second tab.
  storeOrderId(OTHER_TAB_ORDER);
});

describe.each([
  ["Telr", TelrReturnView, "result=authorised"],
  ["Tabby", TabbyReturnView, "result=success"],
  ["Tamara", TamaraReturnView, "result=success"],
  ["Amwal", AmwalReturnView, "transaction_id=amwal-tx"],
] as const)("back from %s while another tab placed an order since", (_name, View, result) => {
  it("checks and confirms the order that was paid, never the other one", async () => {
    link(`orderId=${PAID_ORDER}&paymentTransactionId=tx-1&paymentAttemptId=att-1&${result}`);
    state.poll.mockResolvedValue({ success: true, status: "PAID" });
    render(<View />);
    await waitFor(() => expect(state.replace).toHaveBeenCalledWith(`/order-confirmation/${PAID_ORDER}`));
    expect(state.poll.mock.calls.map(([id]) => id)).toEqual([PAID_ORDER]);
  });
});

describe("back from Telr", () => {
  it("uses the order this browser placed when the link names none (a payment opened before the change)", async () => {
    link("paymentTransactionId=tx-1&result=authorised");
    state.poll.mockResolvedValue({ success: true, status: "PAID" });
    render(<TelrReturnView />);
    await waitFor(() => expect(state.replace).toHaveBeenCalledWith(`/order-confirmation/${OTHER_TAB_ORDER}`));
  });

  it("a declined payment tries the declined order again", async () => {
    link(`orderId=${PAID_ORDER}&result=declined`);
    state.poll.mockResolvedValue({ success: false, status: "DECLINED" });
    render(<TelrReturnView />);
    const again = await screen.findByRole("link", { name: /try again/i });
    expect(again).toHaveAttribute("href", expect.stringContaining(`orderId=${PAID_ORDER}`));
  });

  it("an order the visitor may not see (every status call refused) shows no order and confirms nothing", async () => {
    link(`orderId=${PAID_ORDER}&result=authorised`);
    state.poll.mockResolvedValue({ success: false, status: "TIMEOUT" });
    render(<TelrReturnView />);
    const status = await screen.findByRole("link", { name: /order status/i });
    expect(status).toHaveAttribute("href", expect.stringContaining(`/order-confirmation/${PAID_ORDER}?verify=1`));
    expect(state.replace).not.toHaveBeenCalled();
  });

  // The second tab took the bag back, which cancelled the first order; the shopper then paid it.
  it("a payment taken on an order the second tab released never says 'not paid, try again'", async () => {
    link(`orderId=${PAID_ORDER}&result=authorised`);
    state.poll.mockResolvedValue({ success: false, status: "CANCELLED" });
    render(<TelrReturnView />);
    await screen.findByRole("link", { name: /order status/i });
    expect(screen.queryByRole("link", { name: /try again/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /another/i })).toBeNull();
    expect(document.body.textContent).toMatch(/still confirming/i);
  });

  it("a payment the shopper cancelled at Telr still offers another try", async () => {
    link(`orderId=${PAID_ORDER}&result=cancelled`);
    state.poll.mockResolvedValue({ success: false, status: "CANCELLED" });
    render(<TelrReturnView />);
    expect(await screen.findByRole("link", { name: /try again/i })).toBeTruthy();
  });
});
