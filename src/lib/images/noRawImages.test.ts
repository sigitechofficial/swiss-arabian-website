import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UAE-G1173: shopper photos (catalogue, orders, offers, reviews, menus, home) are downloaded at the size they are
 * shown, through `<SizedImage>` or `<MediaImage>`. Only these files may write a raw `<img>`: static files the optimiser
 * has nothing to do with, and art-directed `<picture>` banners whose sources are sized already.
 */
const STATIC_IMAGE_FILES: Record<string, string> = {
  "src/components/ui/SizedImage.tsx": "the one raw <img> for data photos; its files come from the optimiser",
  "src/brands/sapil/components/content/BlogPostCard.tsx": "brand logo from /public",
  "src/brands/sapil/components/home/HomeVideo.tsx": "brand mark from /public",
  "src/brands/sapil/pages/auth/SapilAuthFrame.tsx": "brand logo from /public",
  "src/brands/sapil/pages/auth/SapilAuthSlides.tsx": "brand logo from /public",
  "src/components/layout/navbar/NavbarMobileFooter.tsx": "country flag",
  "src/components/payments/PaymentBadge.tsx": "local payment SVG",
  "src/components/payments/TabbyLogo.tsx": "Tabby's own file, never re-encoded",
  "src/features/auth/components/AuthShell.tsx": "brand logo",
  "src/features/auth/components/AuthVisualPanel.tsx": "brand logo",
  "src/brands/sapil/v2/home/HomeV2Client.tsx": "Sapil v2 design's own pictures from /public, WebP at the size shown",
  "src/brands/sapil/v2/collection/SocietyV2Client.tsx": "brand logo and the design's bottle pictures from /public",
  "src/brands/sapil/v2/collection/SocietyHeader.tsx": "brand logo from /public",
  "src/brands/sapil/v2/collection/CollectionV2Client.tsx": "brand logo from /public (product photos use MediaImage)",
  "src/brands/sapil/v2/shared/V2Footer.tsx": "brand logo (SVG) from /public",
  "src/brands/sapil/v2/shop/V2ShopFrame.tsx": "brand logo (SVG) from /public (product photos use MediaImage)",
};

/** `<picture>` banners: phone and desktop files, each with its own sized srcSet (stripImages / bannerSource). */
const PICTURE_BANNER_FILES: Record<string, string> = {
  "src/brands/sapil/components/home/HeroCampaign.tsx": "hero, sized sources",
  "src/features/catalog/components/catalog/BannerSlideshow.tsx": "collection banner, sized sources",
  "src/features/catalog/components/catalog/CatalogHero.tsx": "collection hero, sized sources",
  "src/features/cms/components/sections/CmsImageBanner.tsx": "CMS banner, sized sources",
  "src/features/home/components/landing/HeroPicture.tsx": "home hero, sized sources",
};

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.(test|spec)\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("shopper photos are sized (UAE-G1173)", () => {
  const root = process.cwd();
  const files = sourceFiles(join(root, "src"));

  it("switches the raw <img> rule off only for static files", () => {
    const offenders = files
      .filter((file) => readFileSync(file, "utf8").includes("@next/next/no-img-element"))
      .map((file) => relative(root, file).replace(/\\/g, "/"))
      .filter((file) => !(file in STATIC_IMAGE_FILES));
    expect(offenders, "use <SizedImage width={shown px}> (or <MediaImage>) for data photos").toEqual([]);
  });

  it("writes a raw <img> only in the listed files", () => {
    // JSX only: article HTML is sized by features/blog/utils/articleImages.ts.
    const offenders = files
      .filter((file) => file.endsWith(".tsx"))
      .filter((file) => /<img[\s>]/.test(readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")))
      .map((file) => relative(root, file).replace(/\\/g, "/"))
      .filter((file) => !(file in STATIC_IMAGE_FILES) && !(file in PICTURE_BANNER_FILES));
    expect(offenders, "use <SizedImage width={shown px}> (or <MediaImage>) for data photos").toEqual([]);
  });

  it("keeps the list honest: every listed file still has its static image", () => {
    const stale = Object.keys(STATIC_IMAGE_FILES).filter(
      (file) => !readFileSync(join(root, file), "utf8").includes("@next/next/no-img-element"),
    );
    expect(stale).toEqual([]);
  });
});
