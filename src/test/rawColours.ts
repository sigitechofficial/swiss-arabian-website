import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/**
 * Raw colour literals (`#b46e57`, `#fff`, `#16305c80`) written into TypeScript instead of a brand
 * token (UAE-G455). Each brand's colours live in its token stylesheets
 * (`brands/<brand>/theme.css`, `brands/<brand>/root-tokens.css`); a hex in a component is a copy
 * that drifts when the brand changes.
 */
const HEX = /(?<![\w&#/-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})(?![\w-])/gi;

export function countRawColours(code: string): number {
  return code.match(HEX)?.length ?? 0;
}

const SKIP = /\.(test|spec)\.tsx?$|\.d\.ts$/;

/**
 * Brand definitions (`lib/brand/brands/<brand>.ts`) hold the browser bar and app colours
 * (`appColors`, UAE-G879): the viewport and the web app manifest need plain colour values, which
 * no stylesheet token can give. Only that object is not counted (any other colour in the file is);
 * instead each must be a colour of the brand's own token stylesheet (`rawColours.guard.test.ts`),
 * so it cannot drift from it.
 */
const BRAND_DEFINITION = /^lib\/brand\/brands\/[^/]+\.ts$/;
const APP_COLOURS = /appColors:\s*\{[^}]*\}/g;

/** `{ "<path under src>": count }` for every TypeScript file with at least one raw colour. */
export function rawColoursBySrcFile(srcDir: string): Record<string, number> {
  const out: Record<string, number> = {};
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.tsx?$/.test(entry.name) && !SKIP.test(entry.name)) {
        const rel = path.relative(srcDir, full).split(path.sep).join("/");
        const code = readFileSync(full, "utf8");
        const count = countRawColours(BRAND_DEFINITION.test(rel) ? code.replace(APP_COLOURS, "") : code);
        if (count > 0) out[rel] = count;
      }
    }
  };
  walk(srcDir);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * A brand's colours belong in its token stylesheets: `brands/<brand>/theme.css` and
 * `brands/<brand>/root-tokens.css` (UAE-G455). Any other stylesheet holding a hex colour is a
 * second palette.
 */
export const BRAND_TOKEN_STYLESHEET = /^brands\/[^/]+\/(theme|root-tokens)\.css$/;

/** `{ "<path under src>": count }` for every stylesheet outside the brand token files with raw colours. */
export function rawCssColoursBySrcFile(srcDir: string): Record<string, number> {
  const out: Record<string, number> = {};
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith(".css")) {
        const rel = path.relative(srcDir, full).split(path.sep).join("/");
        if (BRAND_TOKEN_STYLESHEET.test(rel)) continue;
        const count = countRawColours(readFileSync(full, "utf8"));
        if (count > 0) out[rel] = count;
      }
    }
  };
  walk(srcDir);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}
