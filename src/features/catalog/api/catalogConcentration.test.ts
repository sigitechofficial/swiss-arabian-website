import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api/apiClient", () => ({ apiGet: vi.fn() }));

import { mapProductDetail } from "./catalog.service";

describe("the kind of perfume on the product page (743)", () => {
  const kind = (concentration?: string | null) =>
    mapProductDetail({ product: { productId: "p1", slug: "musk", name: "Musk", concentration } } as never)?.concentration;

  it("is the server's, and none when the shop has no words for it", () => {
    expect(kind("extrait")).toBe("extrait");
    expect(kind("EDP")).toBe("edp");
    expect(kind("cologne")).toBeNull();
    expect(kind(null)).toBeNull();
    expect(kind()).toBeNull();
  });
});
