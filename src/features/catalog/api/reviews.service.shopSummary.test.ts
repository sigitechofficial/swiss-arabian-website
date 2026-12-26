import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";

const apiGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/apiClient", () => ({ apiGet, apiPost: vi.fn(), apiDelete: vi.fn() }));

import { fetchShopReviewSummary } from "./reviews.service";

const failed = (status: number) => new ApiClientError(status, { code: "X", message: "x" } as never);

describe("the stars of all reviews", () => {
  beforeEach(() => {
    apiGet.mockReset();
  });

  it("are none on a backend from before the all-reviews page", async () => {
    apiGet.mockRejectedValue(failed(404));
    await expect(fetchShopReviewSummary({ zoneCode: "UAE" })).resolves.toBeNull();
  });

  it("fail when the read fails, so an empty page is never kept", async () => {
    apiGet.mockRejectedValue(failed(503));
    await expect(fetchShopReviewSummary({ zoneCode: "UAE" })).rejects.toThrow();
  });
});
