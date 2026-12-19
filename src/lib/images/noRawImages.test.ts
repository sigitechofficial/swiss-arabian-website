import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UAE-G1173: shopper photos (catalogue, orders, offers, reviews, menus) are downloaded at the size they are shown,
 * through `<SizedImage>` or `<MediaImage>`. A raw `<img>` needs the lint rule switched off; only these files may do
 * that, each for a static file the optimiser has nothing to do with.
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
  "src/features/auth/components/AuthFormControls.tsx": "Google / Apple SVG icons",
  "src/features/auth/components/AuthShell.tsx": "brand logo",
  "src/features/auth/components/AuthVisualPanel.tsx": "brand logo",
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

  it("keeps the list honest: every listed file still has its static image", () => {
    const stale = Object.keys(STATIC_IMAGE_FILES).filter(
      (file) => !readFileSync(join(root, file), "utf8").includes("@next/next/no-img-element"),
    );
    expect(stale).toEqual([]);
  });
});
