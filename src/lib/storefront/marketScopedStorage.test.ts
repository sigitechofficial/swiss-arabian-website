import { afterEach, describe, expect, it } from "vitest";
import { marketScopedStorage } from "./brandStorage";

// Azure dev QA-17: on the shared address every market has the same origin; one bag key let the UAE
// bag show and check out on the KSA site after "Switch to KSA".
describe("one stored bag per market", () => {
  afterEach(() => window.localStorage.clear());

  it("keeps each market's bag under its own key", () => {
    let market: string | null = "URD1";
    const storage = marketScopedStorage(() => market);
    storage.setItem("sa-cart-v2", "uae-bag");
    market = "ksa";
    expect(storage.getItem("sa-cart-v2")).toBeNull();
    storage.setItem("sa-cart-v2", "ksa-bag");
    market = "URD1";
    expect(storage.getItem("sa-cart-v2")).toBe("uae-bag");
    expect(window.localStorage.getItem("sa-cart-v2:KSA")).toBe("ksa-bag");
  });

  it("uses the plain key when no market is known yet", () => {
    const storage = marketScopedStorage(() => null);
    storage.setItem("sa-cart-v2", "bag");
    expect(window.localStorage.getItem("sa-cart-v2")).toBe("bag");
  });
});
