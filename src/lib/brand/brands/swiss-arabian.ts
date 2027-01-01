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
    // The favicon of uae.swissarabian.com (Logo_1.png, owner 2026-12-30); a favicon set in the admin wins.
    favicon: "/assets/swiss-arabian-favicon.png",
    appleTouchIcon: "/assets/swiss-arabian-favicon.png",
    appIcons: [],
  },
  seo: {
    defaultDescription: {
      en: "Shop Swiss Arabian perfumes, oud, attars and gift sets online.",
      ar: "تسوّق عطور سويس أرابيان والعود ودهن العود وأطقم الهدايا أونلاين.",
      fr: "Achetez en ligne les parfums, l’oud, les attars et les coffrets cadeaux Swiss Arabian.",
    },
  },
  // The house story on the built-in homepage (UAE-G1265: was shared wording naming Swiss Arabian).
  houseStory: {
    eyebrow: {
      en: "Our Story · Est. 1974",
      ar: "قصتنا · منذ 1974",
      fr: "Notre histoire · Depuis 1974",
    },
    heading: {
      en: "A legacy where two worlds meet",
      ar: "إرث يلتقي فيه عالمان",
      fr: "Un héritage où deux mondes se rencontrent",
    },
    body: {
      en: "For five decades, Swiss Arabian has built its identity on duality — the meeting point of Western craftsmanship and Oriental tradition. From precious beginnings to a house known the world over, that fusion turns deep local knowledge into fragrance of universal quality.",
      ar: "على مدى خمسة عقود، بنت سويس أرابيان هويتها على الثنائية: ملتقى الحِرفة الغربية بالتقاليد الشرقية. من بدايات ثمينة إلى دار يعرفها العالم، يحوّل هذا المزيج المعرفة المحلية العميقة إلى عطور بجودة عالمية.",
      fr: "Depuis cinq décennies, Swiss Arabian a bâti son identité sur une dualité : la rencontre du savoir-faire occidental et de la tradition orientale. Des débuts précieux à une maison reconnue dans le monde entier, cette alliance transforme une connaissance profonde du terroir en parfums d’une qualité universelle.",
    },
    imageAlt: {
      en: "Swiss Arabian heritage",
      ar: "تراث سويس أرابيان",
      fr: "Patrimoine Swiss Arabian",
    },
  },
  catalog: { newInCollection: "new-launches" },
  money: { trimWholeAmounts: false },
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
    reviews: true,
    // Payments is only "saved cards · coming soon" until saving cards is built (owner, 2027-01-01):
    // hidden, and its address goes to the dashboard. Switch on again when saved cards ship.
    accountPayments: false,
  },
});
