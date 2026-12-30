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
    expect(code).not.toMatch(/sapil-accent|bg-terra|text-terra|ring-terra|decoration-terra|#16305c|#005696|#b46e57/);
  });
});

/**
 * UAE-G478. The same widgets wrote their text and dark buttons in Swiss Arabian's ink
 * (`text-sa-primary`, `bg-sa-primary`, rgb(44,36,29)) on Sapil too. They now read `--brand-ink`, set at
 * the page root by each brand's build like `--brand-accent`.
 */
const rootInk = (brand: string) =>
  read(`brands/${brand}/root-tokens.css`).match(/:root\s*\{[^}]*--brand-ink:\s*(#[0-9a-f]{6}|var\(--[\w-]+\));/i)?.[1];

describe("brand ink at the page root (shared widgets, UAE-G478)", () => {
  it.each(BRANDS)("%s sets --brand-ink at :root", (brand) => {
    expect(rootInk(brand)).toMatch(/^(#[0-9a-f]{6}|var\(--[\w-]+\))$/i);
  });

  it("Swiss Arabian's ink is its text colour (dark mode follows it)", () => {
    expect(rootInk("swiss-arabian")).toBe("var(--sa-text-primary)");
  });

  it("Sapil's ink is its design system's ink", () => {
    const ink = read("brands/sapil/theme.css").match(/--sapil-ink:\s*(#[0-9a-f]{6});/i)?.[1];
    expect(rootInk("sapil")).toBe(ink);
  });

  it("the host stylesheet turns the token into Tailwind colours (text-brand-ink …)", () => {
    expect(read("app/globals.css")).toContain("--color-brand-ink: var(--brand-ink);");
  });

  const SHARED_WIDGETS = [
    ...fs
      .readdirSync(path.join(src, "features/assistant/components"))
      .filter((f) => f.endsWith(".tsx") && !/\.(test|spec)\.tsx$/.test(f))
      .map((f) => `features/assistant/components/${f}`),
    "features/onsite/components/OnsiteMessageView.tsx",
    "components/layout/ConsentBanner.tsx",
  ];

  it.each(SHARED_WIDGETS)("%s uses no brand's own ink", (file) => {
    expect(read(file)).not.toMatch(/(^|[^\w-])(bg|text|border|ring|fill|stroke|placeholder|decoration|from|to|via|outline|divide|shadow|accent|caret)-sa-primary\b|sapil-ink/);
  });
});

/**
 * The consent banner's background and the type of everything outside a brand's subtree were
 * Swiss Arabian's on Sapil too (its cream; Benton Sans, "GE SS" for Arabic script). The surface is
 * `--brand-surface` at the root like the ink; Sapil's BrandHead sets its sans for both scripts.
 */
const rootSurface = (brand: string) =>
  read(`brands/${brand}/root-tokens.css`).match(/:root\s*\{[^}]*--brand-surface:\s*(#[0-9a-f]{6}|var\(--[\w-]+\));/i)?.[1];

describe("brand surface and type at the page root (shared widgets)", () => {
  it.each(BRANDS)("%s sets --brand-surface at :root", (brand) => {
    expect(rootSurface(brand)).toMatch(/^(#[0-9a-f]{6}|var\(--[\w-]+\))$/i);
  });

  it("Swiss Arabian's surface is its page background (unchanged for its widgets)", () => {
    expect(rootSurface("swiss-arabian")).toBe("var(--sa-bg-page)");
  });

  it("Sapil's surface is its design system's paper", () => {
    const paper = read("brands/sapil/theme.css").match(/--sapil-paper:\s*(#[0-9a-f]{6});/i)?.[1];
    expect(rootSurface("sapil")).toBe(paper);
  });

  it("the host stylesheet turns the token into a Tailwind colour, and the banner uses it", () => {
    expect(read("app/globals.css")).toContain("--color-brand-surface: var(--brand-surface);");
    expect(read("components/layout/ConsentBanner.tsx")).toContain("bg-brand-surface");
    expect(read("components/layout/ConsentBanner.tsx")).not.toMatch(/(^|[^\w-])bg-page\b/);
  });

  it("the Arabic-script typeface is the brand's, Swiss Arabian's \"GE SS\" by default", () => {
    // After "Currency Signs", which draws only the riyal and dirham signs (UAE-G900).
    expect(read("app/globals.css")).toContain('font-family: "Currency Signs", var(--brand-font-arabic, "GE SS"), "Benton Sans Wide", sans-serif;');
  });

  it("Sapil's head sets its sans as the page font for both scripts", () => {
    const head = read("brands/sapil/BrandHead.tsx");
    expect(head).toContain("--font-site:${SAPIL_SANS}");
    expect(head).toContain("--brand-font-arabic:${SAPIL_SANS}");
  });
});

/**
 * On-site campaigns in the brand's style (QA-88, QA-94): every brand sets the tokens the shared
 * campaign drawing reads, so a campaign on Sapil never falls back to another brand's look.
 */
describe("brand tokens for on-site campaigns", () => {
  const CAMPAIGN_TOKENS = [
    "--brand-on-accent",
    "--brand-line",
    "--brand-muted",
    "--brand-button-radius",
    "--brand-field-radius",
    "--brand-panel-radius",
  ];
  it.each(BRANDS)("%s sets every campaign token at :root", (brand) => {
    const css = read(`brands/${brand}/root-tokens.css`);
    for (const token of CAMPAIGN_TOKENS) expect(css).toMatch(new RegExp(`${token}:\\s*[^;]+;`));
  });

  it("Sapil's campaign tokens are its design system's own values", () => {
    const theme = read("brands/sapil/theme.css");
    const css = read("brands/sapil/root-tokens.css");
    const value = (source: string, token: string) => source.match(new RegExp(`${token}:\\s*([^;]+);`))?.[1]?.trim();
    expect(value(css, "--brand-line")).toBe(value(theme, "--sapil-line-2"));
    expect(value(css, "--brand-muted")).toBe(value(theme, "--sapil-muted"));
  });

  // Owner 2026-12-24: Sapil's chat in its blue and white, not Swiss Arabian's black pill and copper cards.
  it("Sapil's chat fills (launcher, bubble, Send, buttons) and the copper its cards read are its logo blue; Swiss Arabian keeps its own", () => {
    const css = read("brands/sapil/root-tokens.css");
    const value = (token: string) => css.match(new RegExp(`${token}:\\s*([^;]+);`))?.[1]?.trim();
    expect(value("--brand-strong")).toBe(rootAccent("sapil"));
    expect(value("--brand-spark")).toBe("#ffffff");
    expect(css).toMatch(/html:root\s*\{[^}]*--copper:\s*#000000;/);
    // Through the vars, not a blue of its own: `next dev` loads Sapil's theme on Swiss Arabian's pages too.
    expect(read("brands/sapil/theme.css")).toMatch(/--color-copper:\s*var\(--copper\);/);
    expect(read("brands/sapil/theme.css")).toMatch(/--color-copper-deep:\s*var\(--copper-deep\);/);
    // Swiss Arabian sets no strong fill: its launcher, bubbles and filled buttons stay its ink.
    expect(read("brands/swiss-arabian/root-tokens.css")).not.toContain("--brand-strong");
    expect(read("app/globals.css")).toContain("--color-brand-strong: var(--brand-strong, var(--brand-ink));");
  });

  it("each brand names its heading typeface", () => {
    expect(read("brands/swiss-arabian/root-tokens.css")).toContain("--brand-font-heading:");
    expect(read("brands/sapil/BrandHead.tsx")).toContain("--brand-font-heading:${SAPIL_DISPLAY}");
    // One family for headings and text (Sapil font kit): headings take the page font, whose Arabic face draws Arabic headings.
    expect(read("brands/sapil/BrandHead.tsx")).toMatch(/SAPIL_DISPLAY = "var\(--font-site\)"/);
  });
});
