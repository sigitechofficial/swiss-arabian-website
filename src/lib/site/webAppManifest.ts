import type { BrandConfig } from "@/lib/brand/types";

/** The fields of a web app manifest this site sends. */
export type WebAppManifest = {
  name: string;
  short_name: string;
  lang: string;
  start_url: string;
  scope: string;
  display: "minimal-ui";
  theme_color: string;
  background_color: string;
  icons: Array<{ src: string; sizes: string; type: string }>;
};

/**
 * The brand's web app manifest (UAE-G879): its name in the default language, the header and page
 * colours, and its app icons. It opens at the address's root, which takes the visitor to their market.
 */
export function webAppManifest(brand: BrandConfig): WebAppManifest {
  const name = brand.siteName[brand.defaultLocale] ?? brand.siteName.en ?? brand.code;
  return {
    name,
    short_name: name,
    lang: brand.defaultLocale,
    start_url: "/",
    scope: "/",
    display: "minimal-ui",
    theme_color: brand.appColors.theme,
    background_color: brand.appColors.background,
    icons: brand.icons.appIcons.map((icon) => ({ ...icon })),
  };
}
