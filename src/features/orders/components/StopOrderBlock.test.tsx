import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SapilStopOrder } from "@/brands/sapil/components/orders/SapilStopOrder";
import { ApiClientError } from "@/lib/api/apiError";
import { StopOrderBlock } from "./StopOrderBlock";

const stopCustomerOrder = vi.hoisted(() => vi.fn());
const stopOrderAsGuest = vi.hoisted(() => vi.fn());
vi.mock("@/features/account/api/customerOrders.service", () => ({ stopCustomerOrder }));
vi.mock("@/features/tracking/api/orderTracking.service", () => ({ stopOrderAsGuest }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe.each([
  ["Swiss Arabian", StopOrderBlock],
  ["Sapil", SapilStopOrder],
])('"I no longer want this order" (%s)', (_brand, Block) => {
  const show = (props: Partial<Parameters<typeof StopOrderBlock>[0]> = {}) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Block target={{ orderId: "o1" }} stopRequest={{ canAsk: true, askedAt: null }} {...props} />
      </QueryClientProvider>,
    );
  const ask = () => {
    fireEvent.click(screen.getByRole("button", { name: "I no longer want this order" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, stop it" }));
  };

  it("shows nothing when the order cannot be stopped", () => {
    expect(show({ stopRequest: { canAsk: false, askedAt: null } }).container.textContent).toBe("");
  });

  it("asks first, then says the request was sent", async () => {
    stopCustomerOrder.mockResolvedValue({ canAsk: false, askedAt: "2026-12-23T08:00:00.000Z" });
    show();
    ask();
    expect(await screen.findByText(/You asked us to stop this order on/)).toBeTruthy();
    expect(stopCustomerOrder).toHaveBeenCalledWith("o1");
  });

  it("sends a guest's proof", async () => {
    stopOrderAsGuest.mockResolvedValue({ canAsk: false, askedAt: "2026-12-23T08:00:00.000Z" });
    show({ target: { orderNumber: "URD1-1", proof: { email: "guest@example.com" } as never } });
    ask();
    await waitFor(() => expect(stopOrderAsGuest).toHaveBeenCalledWith("URD1-1", { email: "guest@example.com" }));
  });

  it("says so when the parcel arrived meanwhile, and offers no second try", async () => {
    stopCustomerOrder.mockRejectedValue(
      new ApiClientError(422, { code: "STOP_REQUEST_NOT_ALLOWED", message: "x" }),
    );
    show();
    ask();
    expect((await screen.findByRole("alert")).textContent).toContain("can no longer be stopped");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
