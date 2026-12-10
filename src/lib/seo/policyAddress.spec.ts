import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearPolicyAddressCache, policyAddressRedirect } from "./policyAddress";

/** The storefront pages answer of one market: its published page per policy kind. */
function answer(policies: Record<string, string>) {
  return new Response(JSON.stringify({ data: { items: [], policies } }), { status: 200 });
}

const fetchMock = vi.fn();

beforeEach(() => {
  clearPolicyAddressCache();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const ask = (pathname: string, zoneCode = "KWT") =>
  policyAddressRedirect({ pathname, storefrontHost: "kw.example.test", zoneCode, brandCode: "SWISS_ARABIAN" });

describe("policyAddressRedirect (UAE-G457)", () => {
  it("sends an old policy address to the page this market publishes for that kind", async () => {
    // This market keeps its privacy policy under its own handle, not "privacy-policy".
    fetchMock.mockResolvedValue(answer({ PRIVACY: "/pages/privacy-notice", REFUND: "/pages/returns-and-refunds" }));
    expect(await ask("/policies/privacy-policy")).toBe("/pages/privacy-notice");
    expect(await ask("/return-policy")).toBe("/pages/returns-and-refunds");
    expect(await ask("/ar/policies/refund-policy")).toBe("/ar/pages/returns-and-refunds");
    // Asked once for the market, then kept.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/storefront/website/pages?zoneCode=KWT");
    expect((init.headers as Record<string, string>)["x-storefront-host"]).toBe("kw.example.test");
  });

  it("gives no redirect when the market publishes no page of that kind (the address 404s)", async () => {
    fetchMock.mockResolvedValue(answer({ PRIVACY: "/pages/privacy-notice" }));
    expect(await ask("/policies/terms-of-service")).toBeNull();
  });

  it("gives no redirect when the published page keeps the requested address (no loop, UAE-G937)", async () => {
    // A page imported from Shopify keeps its old address: /policies/contact-information is the page.
    fetchMock.mockResolvedValue(answer({ CONTACT: "/policies/contact-information" }));
    expect(await ask("/policies/contact-information")).toBeNull();
    expect(await ask("/ar/policies/contact-information")).toBeNull();
    expect(await ask("/policies/contact-information/")).toBeNull();
  });

  it("never asks for an address that is not a policy", async () => {
    expect(await ask("/products/rose-01")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("serves the address as it is when the backend cannot answer, and asks again next time", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockRejectedValueOnce(new Error("down"));
    expect(await ask("/policies/privacy-policy")).toBeNull();
    expect(errors).toHaveBeenCalled();
    fetchMock.mockResolvedValue(answer({ PRIVACY: "/pages/privacy-notice" }));
    expect(await ask("/policies/privacy-policy")).toBe("/pages/privacy-notice");
    errors.mockRestore();
  });
});
