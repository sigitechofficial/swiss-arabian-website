import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StorefrontReturnSummaryView } from "../types/afterSales";

const cancelAfterSalesRequest = vi.hoisted(() => vi.fn());
vi.mock("../api/afterSales.service", () => ({ cancelAfterSalesRequest }));
vi.mock("@/components/ui/Toaster", () => ({ useFailureToast: () => undefined }));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));

import { useCancelRequest } from "./useCancelRequest";

const request = {
  returnRequestId: "ret-1",
  returnNumber: "RN-1",
  canCancel: true,
} as unknown as StorefrontReturnSummaryView;

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const keys = [
    ["after-sales", "returns", "all", "order-1", 0],
    ["customer-order-detail", "order-1"],
    ["customer-orders", 0],
    ["order-tracking", "URD-1", "account"],
  ];
  for (const key of keys) client.setQueryData(key, { old: true });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const stale = () => keys.map((key) => client.getQueryState(key)?.isInvalidated);
  return { hook: renderHook(() => useCancelRequest(request), { wrapper }), stale };
}

describe("useCancelRequest", () => {
  beforeEach(() => {
    cancelAfterSalesRequest.mockReset();
  });

  it("reads the order again as well as the requests", async () => {
    cancelAfterSalesRequest.mockResolvedValue({});
    const { hook, stale } = setup();
    expect(stale()).toEqual([false, false, false, false]);
    act(() => hook.result.current.confirm());
    await waitFor(() => expect(stale()).toEqual([true, true, true, true]));
  });

  it("also when it was too late to cancel", async () => {
    cancelAfterSalesRequest.mockRejectedValue(new Error("too late"));
    const { hook, stale } = setup();
    act(() => hook.result.current.confirm());
    await waitFor(() => expect(stale()).toEqual([true, true, true, true]));
  });
});
