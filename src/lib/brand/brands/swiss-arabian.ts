import { defineBrand } from "../defineBrand";

/**
 * Swiss Arabian. Values come from the current site (logo files, metadata,
 * CI / Dockerfile defaults). Per-market names and SEO text still come from the
 * backend (SEO Management → Brand identity); these are the fallbacks.
 */
export const swissArabian = defineBrand({
  code: "SWISS_ARABIAN",
  themeKey: "swiss-arabian",
  defaultLocale: "en",
  name: { en: "Swiss Arabian", ar: "سويس أرابيان", fr: "Swiss Arabian" },
  // The brand, never one market: the 404 and other pages without brand identity read it.
  siteName: { en: "Swiss Arabian", ar: "سويس أرابيان", fr: "Swiss Arabian" },
  hosts: {
    production: [
      "uae.swissarabian.com",
      // Qatar is registered as qa.* but the live site is qatar.* (docs/storefront/URL_REDIRECTS.md).
      "qatar.swissarabian.com",
      "qa.swissarabian.com",
      "www.swissarabian.com",
      "swissarabian.com",
    ],
    staging: [
      "ca-swissarabian-website-dev.greenbush-d5b07575.uaenorth.azurecontainerapps.io",
    ],
    local: [],
  },
  logo: {
    src: "/assets/swiss-arabian-online-perfume-store.png",
    footerSrc: "/assets/sa-logo-footer.png",
    alt: {
      en: "Swiss Arabian Online Perfume Store",
      ar: "متجر عطور سويس أرابيان أونلاين",
      fr: "Swiss Arabian, parfumerie en ligne",
    },
    width: 428,
    height: 218,
  },
  // The header and the page are the brand's cream (src/brands/swiss-arabian/theme.css --cream).
  appColors: { theme: "#faf6ee", background: "#faf6ee" },
  icons: {
    // TODO(brand): no dedicated favicon files yet; layout uses the backend favicon, else the logo.
    favicon: "/assets/swiss-arabian-online-perfume-store.png",
    appleTouchIcon: "/assets/swiss-arabian-online-perfume-store.png",
    appIcons: [],
  },
  seo: {
    defaultDescription: {
      en: "Shop Swiss Arabian perfumes, oud, attars and gift sets online.",
      ar: "تسوّق عطور سويس أرابيان والعود ودهن العود وأطقم الهدايا أونلاين.",
      fr: "Achetez en ligne les parfums, l’oud, les attars et les coffrets cadeaux Swiss Arabian.",
    },
  },
  catalog: { newInCollection: "new-launches" },
  features: {
    storeLocator: true,
    blog: true,
    loyalty: true,
    // The build carries the subscription storefront; whether a market sells
    // subscriptions is the admin setting (`/storefront/subscription-settings`).
    subscriptions: true,
    // No gift box purchase flow is built yet: off until it ships (UAE-G907; its placeholder
    // route, which only answered "not found", is gone).
    giftBox: false,
    employeeBenefits: true,
  },
});
