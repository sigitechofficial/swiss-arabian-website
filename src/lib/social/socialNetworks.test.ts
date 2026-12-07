import { describe, expect, it } from "vitest";
import { brandSocialLinks } from "./brandSocialLinks";

describe("brand social links (UAE-G456)", () => {
  it("draws the server's networks in the server's order, X as x", () => {
    const links = brandSocialLinks({
      socialLinks: [
        { network: "instagram", url: "https://www.instagram.com/sapilperfumes" },
        { network: "tiktok", url: "https://www.tiktok.com/@sapil.perfumes" },
        { network: "x", url: "https://x.com/brand" },
      ],
    });
    expect(links.map((link) => [link.network, link.label, link.url])).toEqual([
      ["instagram", "Instagram", "https://www.instagram.com/sapilperfumes"],
      ["tiktok", "TikTok", "https://www.tiktok.com/@sapil.perfumes"],
      ["x", "X", "https://x.com/brand"],
    ]);
  });

  it("never works a network out from a link's words or address", () => {
    // An address on instagram.com with no network named by the server is not an Instagram link.
    expect(brandSocialLinks({ socialLinks: [{ network: "blog", url: "https://instagram.com/x" }] })).toEqual([]);
    // "twitter" is not a network name: X is x.
    expect(brandSocialLinks({ socialLinks: [{ network: "twitter", url: "https://x.com/brand" }] })).toEqual([]);
  });

  it("has nothing to draw without the server's list", () => {
    expect(brandSocialLinks(null)).toEqual([]);
    expect(brandSocialLinks({ sameAs: ["https://instagram.com/brand"] })).toEqual([]);
  });
});
