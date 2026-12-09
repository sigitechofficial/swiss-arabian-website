// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({
  unstable_cache: (fn: () => unknown) => fn,
  revalidateTag: (...args: unknown[]) => revalidateTag(...args),
}));

import { POST } from "@/app/api/site-config/revalidate/route";
import { apiGet, apiPost } from "@/lib/api/apiClient";
import { setServerStorefrontHostResolver } from "@/lib/api/storefrontHost";
import { siteIntegrationsTag, sitePagesTag } from "./siteIntegrations.types";
import { siteRefreshSignature } from "./siteRefreshSignature";

/**
 * UAE-G452 (DECISIONS 45): catalogue pages were kept for 5 minutes and nothing expired them when a
 * price, stock or visibility changed. The backend now sends a signed refresh with the catalogue
 * scope; the pages' server-side reads carry the address's pages tag, which that refresh expires.
 */
const SECRET = "c".repeat(40);

function call(body: string) {
  const ts = String(Math.floor(Date.now() / 1000));
  return POST(
    new Request("http://localhost/api/site-config/revalidate", {
      method: "POST",
      headers: { "x-site-timestamp": ts, "x-site-signature": siteRefreshSignature(SECRET, ts, body) },
      body,
    }),
  );
}

describe("catalogue pages follow the backend's refresh (UAE-G452)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    revalidateTag.mockClear();
  });

  it("a catalogue refresh expires the named addresses' pages, not their settings", async () => {
    vi.stubEnv("SITE_REVALIDATE_SECRET", SECRET);
    const res = await call(
      JSON.stringify({ hosts: ["uae.swissarabian.com", "swissarabian.com"], reason: "stock", scope: "catalog" }),
    );
    expect(res.status).toBe(200);
    expect(revalidateTag.mock.calls).toEqual([
      [sitePagesTag("uae.swissarabian.com"), { expire: 0 }],
      [sitePagesTag("swissarabian.com"), { expire: 0 }],
    ]);
    expect(sitePagesTag("uae.swissarabian.com")).not.toBe(siteIntegrationsTag("uae.swissarabian.com"));
  });

  it("refuses a scope it does not know (and expires nothing)", async () => {
    vi.stubEnv("SITE_REVALIDATE_SECRET", SECRET);
    const res = await call(JSON.stringify({ hosts: ["uae.swissarabian.com"], scope: "everything" }));
    expect(res.status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("a page's server-side reads carry the address's pages tag; writes do not", async () => {
    setServerStorefrontHostResolver(async () => "UAE.swissarabian.com");
    const inits: RequestInit[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: string, init?: RequestInit) => {
        inits.push(init ?? {});
        return new Response(JSON.stringify({ success: true, data: {} }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }),
    );
    await apiGet("/storefront/catalog/products/oud");
    await apiPost("/storefront/onsite/events", {});
    expect((inits[0] as { next?: { tags: string[] } }).next).toEqual({
      tags: ["site-pages:uae.swissarabian.com"],
    });
    expect((inits[1] as { next?: unknown }).next).toBeUndefined();
  });

  it("names the address without its port, as the backend does", () => {
    expect(sitePagesTag(" Sapil.test:3004 ")).toBe("site-pages:sapil.test");
  });
});
