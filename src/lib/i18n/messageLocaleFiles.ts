import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/**
 * BUILD TIME ONLY (next.config.ts, vitest.config.ts): the languages one brand's website can show,
 * read from the message files that exist. A language is shown when the site wording
 * (`src/messages/<lang>.json`) exists and, for a brand with wording of its own
 * (`src/brands/<theme>/i18n/messages/`), that brand's `<lang>/` folder exists too. So adding a
 * language is its message files plus the market's language in the admin: no code change.
 *
 * The reference language (the one every message is written in first, and the fallback where no
 * market is known) comes first. The list is passed to the bundle as `STOREFRONT_MESSAGE_LOCALES`
 * (read by `locales.ts`).
 */

/** The language every message is first written in (`src/messages/<reference>.json` defines every key). */
export const REFERENCE_MESSAGE_LOCALE = "en";

const LOCALE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;

export function messageLocaleFiles(root: string, theme: string): string[] {
  const site = path.join(root, "src", "messages");
  const siteLocales = readdirSync(site)
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.replace(/\.json$/, ""))
    .filter((code) => LOCALE.test(code));
  const brandDir = path.join(root, "src", "brands", theme, "i18n", "messages");
  const brandLocales = existsSync(brandDir)
    ? new Set(readdirSync(brandDir).filter((name) => LOCALE.test(name) && statSync(path.join(brandDir, name)).isDirectory()))
    : null;
  const shown = siteLocales.filter((code) => !brandLocales || brandLocales.has(code)).sort();
  if (!shown.includes(REFERENCE_MESSAGE_LOCALE)) {
    throw new Error(`messageLocaleFiles: no ${REFERENCE_MESSAGE_LOCALE} wording for the ${theme} website`);
  }
  return [REFERENCE_MESSAGE_LOCALE, ...shown.filter((code) => code !== REFERENCE_MESSAGE_LOCALE)];
}
