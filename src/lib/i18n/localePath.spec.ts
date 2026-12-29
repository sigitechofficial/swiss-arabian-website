import { describe, expect, it } from "vitest";
import {
  catalogAlternates,
  internalLocalePath,
  isLocaleSwitchablePath,
  localeFromPathname,
  localePrefixOf,
  localizeHref,
  publicPathname,
  stripLocalePrefix,
  withLocalePrefix,
} from "./localePath";
import type { LocaleConfig } from "./locales";

const EN_AR: LocaleConfig = { locales: ["en", "ar"], defaultLocale: "en" };

describe("locale paths", () => {
  it("keeps the handle and only adds the Arabic prefix", () => {
    expect(withLocalePrefix("/products/vanilla-01", "ar", EN_AR)).toBe("/ar/products/vanilla-01");
    expect(withLocalePrefix("/ar/products/vanilla-01", "en", EN_AR)).toBe("/products/vanilla-01");
    expect(withLocalePrefix("/", "ar", EN_AR)).toBe("/ar");
    expect(stripLocalePrefix("/ar")).toBe("/");
  });

  it("reads the language from the address (default locale: no prefix)", () => {
    expect(localeFromPathname("/ar/products", EN_AR)).toBe("ar");
    expect(localeFromPathname("/products", EN_AR)).toBe("en");
    // Only whole segments count.
    expect(localeFromPathname("/arabica", EN_AR)).toBe("en");
    // Any language the website can show is a prefix; whether a market serves it is the proxy's call.
    expect(localePrefixOf("/fr/products")).toBe("fr");
    expect(localePrefixOf("/de/products")).toBeNull();
  });

  it("treats the internal default-locale route (/en/…) as the bare address", () => {
    expect(localeFromPathname("/en/products", EN_AR)).toBe("en");
    expect(stripLocalePrefix("/en/products")).toBe("/products");
    expect(withLocalePrefix("/en/products", "ar", EN_AR)).toBe("/ar/products");
    expect(internalLocalePath("/products", "en")).toBe("/en/products");
    expect(internalLocalePath("/", "ar")).toBe("/ar");
  });

  it("localizes links for the language being read", () => {
    expect(localizeHref("/products?sort=new#top", "/ar/collections/x")).toBe("/ar/products?sort=new#top");
    expect(localizeHref("/products", "/collections/x")).toBe("/products");
    expect(localizeHref("/checkout", "/ar")).toBe("/ar/checkout");
    expect(localizeHref("/checkout", "/products")).toBe("/checkout");
    expect(localizeHref("/ar/faq", "/")).toBe("/ar/faq");
    expect(localizeHref("https://example.com/x", "/ar")).toBe("https://example.com/x");
  });

  it("reads the page's internal path on the server as the address the shopper sees (626)", () => {
    const AR_EN: LocaleConfig = { locales: ["ar", "en"], defaultLocale: "ar" };
    for (const [internal, seen, config] of [
      ["/sp.localhost__3045/en", "/", EN_AR],
      ["/sp.localhost__3045/en/blog", "/blog", EN_AR],
      ["/uae.swissarabian.com/ar/products/oud", "/ar/products/oud", EN_AR],
      ["/swissarabian.com~KSA/en/faq", "/~KSA/faq", EN_AR],
      ["/swissarabian.com~KSA/ar/faq", "/~KSA/ar/faq", EN_AR],
      ["/swissarabian.com~KSA/ar", "/~KSA", AR_EN],
      ["/localhost__3004/en/faq", "/en/faq", AR_EN],
    ] as const) {
      expect(publicPathname(internal, config), internal).toBe(seen);
      expect(localizeHref("/products?sort=new#top", internal, config)).toBe(
        localizeHref("/products?sort=new#top", seen, config),
      );
      expect(stripLocalePrefix(internal)).toBe(stripLocalePrefix(seen));
    }
  });

  it("leaves the addresses shoppers see as they are", () => {
    for (const path of ["/", "/ar", "/blog", "/~KSA/ar/faq", "/en/faq", "/products/no.5", "/no.5/details", "/collections/ar/x"]) {
      expect(publicPathname(path, EN_AR)).toBe(path);
    }
  });

  it("lists every configured language and x-default in the alternates", () => {
    expect(catalogAlternates("/ar/products/vanilla-01", "ar", EN_AR)).toEqual({
      canonical: "/ar/products/vanilla-01",
      languages: {
        en: "/products/vanilla-01",
        ar: "/ar/products/vanilla-01",
        "x-default": "/products/vanilla-01",
      },
    });
    expect(catalogAlternates("/", "en", EN_AR)).toEqual({
      canonical: "/",
      languages: { en: "/", ar: "/ar", "x-default": "/" },
    });
  });

  it("keeps the language through checkout, sign-in, tracking and the confirmation", () => {
    for (const path of [
      "/checkout",
      "/checkout/payment/stripe",
      "/checkout/payment/cancel?orderId=1",
      "/login?returnTo=%2Fcart",
      "/register",
      "/forgot-password",
      "/reset-password",
      "/verify?email=x",
      "/track",
      "/track/SA-1001",
      "/order-confirmation/abc",
    ]) {
      expect(localizeHref(path, "/ar/cart")).toBe(`/ar${path}`);
      expect(localizeHref(path, "/cart")).toBe(path);
      expect(isLocaleSwitchablePath(path.split("?")[0]!)).toBe(true);
    }
  });

  it("leaves the payment providers' fixed return addresses unprefixed", () => {
    expect(isLocaleSwitchablePath("/payments/tabby/return")).toBe(false);
    expect(localizeHref("/payments/telr/return", "/ar")).toBe("/payments/telr/return");
  });

  it("keeps language on shop paths", () => {
    expect(isLocaleSwitchablePath("/products/vanilla-01")).toBe(true);
    expect(isLocaleSwitchablePath("/subscriptions")).toBe(true);
    expect(isLocaleSwitchablePath("/account/orders")).toBe(true);
  });

  it("follows each market's languages and default (admin: Markets → languages)", () => {
    const arabicFirst: LocaleConfig = { locales: ["ar", "en", "fr"], defaultLocale: "ar" };
    expect(withLocalePrefix("/products", "ar", arabicFirst)).toBe("/products");
    expect(withLocalePrefix("/products", "en", arabicFirst)).toBe("/en/products");
    expect(localeFromPathname("/products", arabicFirst)).toBe("ar");
    expect(localizeHref("/faq", "/en/products", arabicFirst)).toBe("/en/faq");
    expect(localizeHref("/faq", "/products", arabicFirst)).toBe("/faq");
    expect(catalogAlternates("/faq", "fr", arabicFirst)).toEqual({
      canonical: "/fr/faq",
      languages: { ar: "/faq", en: "/en/faq", fr: "/fr/faq", "x-default": "/faq" },
    });
  });

  it("without the market's languages keeps the address's own prefix", () => {
    expect(localizeHref("/faq", "/ar/products")).toBe("/ar/faq");
    expect(localizeHref("/faq", "/products")).toBe("/faq");
  });
});
