"use client";

import { dir as textDirection } from "@/lib/i18n/locales";
import { payOptNote } from "@/styles/checkoutChrome";
import { useTabbyCheckoutCard } from "../../hooks/useTabbyCheckoutCard";
import type { TabbyLang, TabbySnippetConfig } from "../../utils/tabby";

/**
 * Tabby's own checkout snippet, shown under the Tabby option while it is
 * selected. It is rebuilt whenever the total, currency or language changes.
 * If the script can't load, or the space is narrower than the snippet needs, Tabby's standard
 * wording is shown instead.
 */
export function TabbyCheckoutCard({
  config,
  total,
  currency,
  lang,
}: {
  config: TabbySnippetConfig | null;
  total: number;
  currency: string;
  lang: TabbyLang;
}) {
  const { hostRef, wrapRef, fallback } = useTabbyCheckoutCard({ config, total, currency, lang });
  return (
    <div ref={wrapRef} className="min-w-0" dir={textDirection(lang)}>
      {fallback != null ? <p className={payOptNote}>{fallback}</p> : <div ref={hostRef} />}
    </div>
  );
}
