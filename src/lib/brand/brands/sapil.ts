import { defineBrand } from "../defineBrand";

/**
 * Sapil. Placeholders are marked TODO(brand) — fill them before Sapil goes
 * live. With no production host listed, `npm run check:brand` refuses a
 * production Sapil build on purpose.
 */
export const sapil = defineBrand({
  code: "SAPIL",
  themeKey: "sapil",
  defaultLocale: "en",
  // TODO(brand): confirm the Arabic brand name with Sapil.
  name: { en: "Sapil", ar: "سابيل", fr: "Sapil" },
  siteName: { en: "Sapil", ar: "سابيل", fr: "Sapil" },
  hosts: {
    // TODO(brand): Gulf shop domains. sapil.com is Sapil's international Shopify store, not this site.
    production: [],
    staging: ["sapil-website.vercel.app"],
    local: ["sapil.test"],
  },
  logo: {
    // The official logo with "Since 1997", as on uae.sapil.com (owner 2026-12-30), trimmed to its ink.
    src: "/assets/sapil-online-perfume-store-since-1997.png",
    alt: { en: "Sapil Online Perfume Store", ar: "متجر عطور سابيل أونلاين", fr: "Sapil, parfumerie en ligne" },
    width: 468,
    height: 240,
  },
  // Sapil's surface (src/brands/sapil/root-tokens.css --brand-surface).
  appColors: { theme: "#f7f3ee", background: "#f7f3ee" },
  icons: {
    // Sapil's own favicon, as on uae.sapil.com (owner 2026-12-30); a favicon set in the admin wins.
    favicon: "/assets/sapil-favicon.png",
    appleTouchIcon: "/assets/sapil-apple-touch-icon.png",
    appIcons: [],
  },
  seo: {
    // TODO(brand): Sapil's approved default description.
    defaultDescription: {
      en: "Shop Sapil perfumes online.",
      ar: "تسوّق عطور سابيل أونلاين.",
      fr: "Achetez en ligne les parfums Sapil.",
    },
  },
  // TODO(brand): which sections Sapil launches with. The Journal is built from the v9 blog design.
  catalog: { newInCollection: "new-arrivals" },
  // "⃃63", never "⃃63.00", in the shared widgets too (the chat, offers), as on Sapil's own pages.
  money: { trimWholeAmounts: true },
  features: {
    storeLocator: false,
    blog: true,
    loyalty: false,
    // No Sapil subscription screens exist (the shared views are Swiss Arabian's):
    // the build carries none, whatever the admin's subscription setting says.
    subscriptions: false,
    giftBox: false,
    employeeBenefits: false,
    reviews: false,
  },
});
