import { localizeHref } from "@/lib/i18n/localePath";
import type { LocaleConfig } from "@/lib/i18n/locales";

/**
 * Site-relative links inside an article (`/products/x`, `/collections/x`, `/blog/x`), stored the
 * same for every market (G1141), follow the page they are read on: its language and, on the
 * shared address, its market (`/~KWT/ar/products/x`) — the rule every other link of the site
 * uses (`localizeHref`). Outside links are left as they are.
 */
export function localizeArticleLinks(html: string, pagePath: string, config: LocaleConfig): string {
  return html.replace(/(<a\b[^>]*?\bhref\s*=\s*)(["'])(\/(?!\/)[^"']*)\2/gi, (_m, start: string, quote: string, href: string) =>
    `${start}${quote}${localizeHref(href, pagePath, config)}${quote}`,
  );
}
