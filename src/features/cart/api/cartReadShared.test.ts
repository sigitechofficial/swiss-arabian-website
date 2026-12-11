import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ shopperGet: vi.fn() }));
vi.mock("@/lib/api/apiClient", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  shopperGet: api.shopperGet,
}));

import { getActiveCart } from "./cart.service";

// QA-123: two callers reading the same bag at the same moment share one request; a later read is fresh.
describe("getActiveCart", () => {
  beforeEach(() => api.shopperGet.mockReset());

  it("shares a read already in flight, and asks again once it answered", async () => {
    let answer!: (value: unknown) => void;
    api.shopperGet.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    const first = getActiveCart("c1");
    const second = getActiveCart("c1");
    expect(api.shopperGet).toHaveBeenCalledTimes(1);
    answer({ id: "c1" });
    await expect(first).resolves.toEqual({ id: "c1" });
    await expect(second).resolves.toEqual({ id: "c1" });

    api.shopperGet.mockResolvedValueOnce({ id: "c1", fresh: true });
    await expect(getActiveCart("c1")).resolves.toEqual({ id: "c1", fresh: true });
    expect(api.shopperGet).toHaveBeenCalledTimes(2);
  });
});
