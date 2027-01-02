import { describe, expect, it } from "vitest";
import { discountLink } from "./discountLink";

const open = (address: string) => {
  const url = new URL(address, "https://uae.swissarabian.com");
  const link = discountLink(url.pathname, url);
  return link && { code: link.code, to: link.location.toString().replace("https://uae.swissarabian.com", "") };
};

describe("discountLink", () => {
  it("opens the named page with the code and the campaign tags", () => {
    expect(open("/discount/SARA10?redirect=/collections/oud&utm_source=ig")).toEqual({ code: "SARA10", to: "/collections/oud?utm_source=ig" });
    expect(open("/discount/SARA10?redirect=%2Fcollections%2Foud%3Fsort%3Dnew&gclid=1")).toEqual({ code: "SARA10", to: "/collections/oud?sort=new&gclid=1" });
  });

  it("opens the home page without one", () => {
    expect(open("/discount/SARA10?utm_source=qr")).toEqual({ code: "SARA10", to: "/?utm_source=qr" });
  });

  it("keeps the language", () => {
    expect(open("/ar/discount/SARA10?redirect=/products/oud")).toEqual({ code: "SARA10", to: "/ar/products/oud" });
    expect(open("/ar/discount/SARA10?redirect=/ar/products/oud")).toEqual({ code: "SARA10", to: "/ar/products/oud" });
  });

  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/%09/evil.com", "/.//evil.com", "javascript:alert(1)", "evil.com"])(
    "never leaves the website: %s",
    (redirect) => expect(open(`/discount/A?redirect=${redirect}`)?.to).toBe("/"),
  );

  it("reads a code written for an address, and leaves out one that is none", () => {
    expect(open("/discount/20%25%20OFF")?.code).toBe("20% OFF");
    expect(open("/discount/%00")?.code).toBeNull();
    expect(open(`/discount/${"A".repeat(101)}`)?.code).toBeNull();
    expect(open("/discount/%E0%A4%A")).toEqual({ code: null, to: "/" });
  });

  it("is no other address", () => {
    for (const path of ["/discount", "/discount/", "/discount/a/b", "/pages/discount/a"]) expect(open(path)).toBeNull();
  });
});
