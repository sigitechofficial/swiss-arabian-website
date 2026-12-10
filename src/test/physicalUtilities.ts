import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/**
 * Physical left/right Tailwind utilities (UAE-G872): `left-3`, `mr-2`, `pl-4`, `text-right`,
 * `border-l`, `rounded-r`… place things on the same side whatever the reading direction, so an
 * Arabic page gets them on the wrong side. Use the logical ones (`start-3`, `me-2`, `ps-4`,
 * `text-end`, `border-s`, `rounded-e`). The words "left-to-right" / "right-to-left" are not utilities.
 */
const PHYSICAL =
  /(?<![\w-])(?:[\w[\]=&>:*.,()-]*:)?(?:-?(?:left|right)-(?!to-)[\w[(.]|-?(?:ml|mr|pl|pr)-[\w[(.]|text-left\b|text-right\b|border-[lr](?:-|\b)|rounded-[lr](?:-|\b)|rounded-[tb][lr](?:-|\b)|float-(?:left|right)\b|scroll-[mp][lr]-)/g;

export function countPhysicalUtilities(code: string): number {
  return code.match(PHYSICAL)?.length ?? 0;
}

const SKIP = /\.(test|spec)\.tsx?$|\.d\.ts$/;

/** `{ "<path under src>": count }` for Swiss Arabian TypeScript (Sapil keeps its own kit). */
export function physicalUtilitiesBySrcFile(srcDir: string): Record<string, number> {
  const out: Record<string, number> = {};
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (path.relative(srcDir, full).split(path.sep).join("/") === "brands/sapil") continue;
        walk(full);
      } else if (/\.tsx?$/.test(entry.name) && !SKIP.test(entry.name)) {
        const rel = path.relative(srcDir, full).split(path.sep).join("/");
        if (rel === "test/physicalUtilities.ts") continue; // this file names them to find them
        const count = countPhysicalUtilities(readFileSync(full, "utf8"));
        if (count > 0) out[rel] = count;
      }
    }
  };
  walk(srcDir);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}
