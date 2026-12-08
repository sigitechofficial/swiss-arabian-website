// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import tailwind from "@tailwindcss/postcss";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

/**
 * UAE-G478. Sapil's theme was a second Tailwind build: it re-emitted the utilities used in its folder
 * (`.inset-x-0`, `.flex` …) into a layer after the host's `utilities`, so on a Sapil page those plain
 * utilities beat the host's responsive variants (`sm:inset-x-auto`) on every shared widget: the chat
 * panel opened against the left edge on desktop. Each brand's build now has one Tailwind entry
 * (`src/brands/<brand>/styles.css`, chosen at build time like `@brand-ui`), so every utility is emitted
 * once and every variant sorts after the plain utilities, whichever brand.
 */

const root = path.resolve(__dirname, "../..");
const src = path.join(root, "src");
const BRANDS = fs
  .readdirSync(__dirname, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);

function cssFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return cssFiles(full);
    return e.name.endsWith(".css") ? [full] : [];
  });
}

const rel = (file: string) => path.relative(src, file).split(path.sep).join("/");

async function build(brand: string): Promise<string> {
  const from = path.join(__dirname, brand, "styles.css");
  const result = await postcss([tailwind({ base: root })]).process(fs.readFileSync(from, "utf8"), { from });
  return result.css;
}

describe("one Tailwind build per brand (UAE-G478)", () => {
  it("the only stylesheets that load Tailwind are the brands' entries", () => {
    const entries = cssFiles(src)
      .filter((file) => /@import\s+["']tailwindcss(\/[\w.-]+)?["']/.test(fs.readFileSync(file, "utf8")))
      .map(rel)
      .sort();
    expect(entries).toEqual(BRANDS.map((brand) => `brands/${brand}/styles.css`).sort());
  });

  it("no stylesheet adds a cascade layer of its own (a later layer beats every host utility)", () => {
    for (const file of cssFiles(src)) {
      const layers = [...fs.readFileSync(file, "utf8").matchAll(/@layer\s+([\w-]+(?:\s*,\s*[\w-]+)*)\s*[;{]/g)]
        .flatMap((m) => m[1].split(/\s*,\s*/));
      expect(layers.filter((l) => !["theme", "base", "components", "utilities"].includes(l)), rel(file)).toEqual([]);
    }
  });

  it("the root layouts load the brand's entry, never a stylesheet of their own", () => {
    for (const file of ["app/[site]/[locale]/layout.tsx", "app/global-error.tsx", "app/global-not-found.tsx"]) {
      const code = fs.readFileSync(path.join(src, file), "utf8");
      expect(code, file).toContain('import "@brand-styles";');
      expect(code, file).not.toMatch(/import\s+["'][^"']+\.css["']/);
    }
  });

  it("no component loads a brand's theme by itself (it would be a second build)", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.(tsx?|jsx?)$/.test(e.name) && /import\s+["'][^"']*theme\.css["']/.test(fs.readFileSync(full, "utf8")))
          offenders.push(rel(full));
      }
    };
    walk(src);
    expect(offenders).toEqual([]);
  });

  it(
    "on Sapil a shared widget's responsive variant beats a plain utility Sapil also uses (chat panel)",
    async () => {
      const css = await build("sapil");
      const plain = [...css.matchAll(/(^|\n)\s*\.inset-x-0\s*\{/g)];
      expect(plain).toHaveLength(1);
      const variant = css.indexOf(".sm\\:inset-x-auto");
      expect(variant).toBeGreaterThan(plain[0].index ?? -1);
      // Sapil's own design system is in the same build: its breakpoints and tokens.
      expect(css).toContain(".max-1280\\:");
      expect(css).toContain("--sapil-accent");
    },
    60_000,
  );

  it(
    "a Swiss Arabian build carries none of Sapil's design system",
    async () => {
      const css = await build("swiss-arabian");
      expect(css).toContain(".sm\\:inset-x-auto");
      expect(css).not.toMatch(/--sapil-|\.max-1280\\:|sapil-/);
    },
    60_000,
  );

  it.each(BRANDS)(
    "%s's build carries Swiss Arabian's palette from its token file, light and dark (UAE-G455)",
    async (brand) => {
      const css = await build(brand);
      expect(css).toMatch(/--sa-action-primary:\s*#a76651/);
      expect(css).toMatch(/html\.dark\s*\{[^}]*--sa-bg-page:\s*#1b1512/);
      expect(css).toMatch(/--sa-celebrate-green:\s*#2f7d4a/);
      // The palette's fixed Tailwind colours still make their utilities (bg-cream …).
      expect(css).toMatch(/\.bg-cream\s*\{[^}]*#fbf7f0/);
    },
    60_000,
  );
});
