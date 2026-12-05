import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UAE-G247. The chat widget used `bg-sapil-accent`, but Sapil's tokens exist only inside its
 * `[data-brand="sapil"]` page subtree and the widget is mounted outside it (in the locale layout), so
 * on Sapil its header and buttons had no background: white on white. The shared widgets now read one
 * token, `--brand-accent`, that each brand's build sets at the page root.
 */

const src = path.join(__dirname, "..");
const read = (file: string) => fs.readFileSync(path.join(src, file), "utf8");
const BRANDS = fs
  .readdirSync(__dirname, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);
const rootAccent = (brand: string) =>
  read(`brands/${brand}/root-tokens.css`).match(/:root\s*\{[^}]*--brand-accent:\s*(#[0-9a-f]{6}|var\(--[\w-]+\));/i)?.[1];

describe("brand tokens at the page root (shared widgets)", () => {
  it.each(BRANDS)("%s sets --brand-accent at :root and its BrandHead loads it", (brand) => {
    expect(rootAccent(brand)).toMatch(/^(#[0-9a-f]{6}|var\(--[\w-]+\))$/i);
    expect(read(`brands/${brand}/BrandHead.tsx`)).toContain('import "./root-tokens.css";');
  });

  it("Swiss Arabian's accent is its terra (one source: --sa-action-primary, UAE-G372)", () => {
    const terra = read("app/globals.css").match(/--color-terra:\s*(var\(--[\w-]+\));/i)?.[1];
    expect(rootAccent("swiss-arabian")).toBe(terra);
  });

  it("Sapil's accent is its design system's navy", () => {
    const navy = read("brands/sapil/theme.css").match(/--sapil-accent:\s*(#[0-9a-f]{6});/i)?.[1];
    expect(rootAccent("sapil")).toBe(navy);
  });

  it("the host stylesheet turns the token into Tailwind colours (bg-brand-accent …)", () => {
    expect(read("app/globals.css")).toContain("--color-brand-accent: var(--brand-accent);");
  });

  it.each([
    "features/assistant/components/AssistantWidget.tsx",
    "features/assistant/components/ReplyText.tsx",
    "features/assistant/components/AssistantAvatar.tsx",
    "features/onsite/components/OnsiteMessageView.tsx",
    "components/layout/ConsentBanner.tsx",
  ])("%s uses no brand-scoped colour and no copy of a brand's colour", (file) => {
    const code = read(file);
    expect(code).not.toMatch(/sapil-accent|bg-terra|text-terra|ring-terra|decoration-terra|#16305c|#b46e57/);
  });
});
