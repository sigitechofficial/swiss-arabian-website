import { describe, expect, it, vi } from "vitest";
import { marketLandingUrl, productSlugOf } from "./marketLanding";

const BASE = "https://shop.example";

describe("where a market switch lands (QA-43)", () => {
  it("reads the product handle of a product page, in any market and language", () => {
    expect(productSlugOf("/~URD1/products/madly-in-love")).toBe("madly-in-love");
    expect(productSlugOf("/~URD1/ar/products/madly-in-love")).toBe("madly-in-love");
    expect(productSlugOf("/products/oud")).toBe("oud");
    expect(productSlugOf("/~URD1/collections/perfumes")).toBeNull();
  });

  it("keeps the same product page when the other market sells it", async () => {
    const lookup = vi.fn().mockResolvedValue({ product: {}, missing: false });
    const target = `${BASE}/~KSA/products/madly-in-love`;
    await expect(marketLandingUrl(target, "KSA", "/~URD1/products/madly-in-love", lookup)).resolves.toBe(target);
    expect(lookup).toHaveBeenCalledWith("madly-in-love", "KSA");
  });

  it("goes to the other market's home, same language, when it does not sell the product", async () => {
    const lookup = vi.fn().mockResolvedValue({ product: null, missing: true });
    await expect(
      marketLandingUrl(`${BASE}/~KSA/ar/products/madly-in-love?ref=x`, "KSA", "/~URD1/ar/products/madly-in-love", lookup),
    ).resolves.toBe(`${BASE}/~KSA/ar`);
  });

  it("keeps the page when the catalogue cannot be asked", async () => {
    const lookup = vi.fn().mockRejectedValue(new Error("down"));
    const target = `${BASE}/~KSA/products/oud`;
    await expect(marketLandingUrl(target, "KSA", "/~URD1/products/oud", lookup)).resolves.toBe(target);
  });

  it("does not look anything up off a product page", async () => {
    const lookup = vi.fn();
    const target = `${BASE}/~KSA/collections/perfumes`;
    await expect(marketLandingUrl(target, "KSA", "/~URD1/collections/perfumes", lookup)).resolves.toBe(target);
    expect(lookup).not.toHaveBeenCalled();
  });
});
