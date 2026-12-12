"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  tabbyFallbackText,
  type TabbyLang,
  type TabbySnippetConfig,
} from "../utils/tabby";
import { toDecimalString } from "@/lib/format/money";

type TabbyCardOptions = {
  selector: string;
  currency: string;
  price: string;
  lang: TabbyLang;
  shouldInheritBg: boolean;
  publicKey: string;
  merchantCode: string;
};

declare global {
  interface Window {
    TabbyCard?: new (options: TabbyCardOptions) => unknown;
  }
}

const LOAD_TIMEOUT_MS = 8000;

/** Loads Tabby's `tabby-card.js` once per script host; resolves when `TabbyCard` exists. */
function loadTabbyCard(scriptBase: string): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.TabbyCard) return Promise.resolve();

  const src = `${scriptBase}/tabby-card.js`;
  let script = document.querySelector<HTMLScriptElement>(`script[data-tabby-card="${src}"]`);
  if (!script) {
    script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.tabbyCard = src;
    document.head.appendChild(script);
  }
  const element = script;

  return new Promise<void>((resolve, reject) => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      if (window.TabbyCard) {
        window.clearInterval(timer);
        resolve();
      } else if (Date.now() - started > LOAD_TIMEOUT_MS) {
        window.clearInterval(timer);
        reject(new Error("Tabby card did not load"));
      }
    }, 100);
    element.addEventListener(
      "error",
      () => {
        window.clearInterval(timer);
        reject(new Error("Tabby card did not load"));
      },
      { once: true },
    );
  });
}

/**
 * Tabby's own checkout snippet (`TabbyCard`), mounted into `hostRef` and
 * rebuilt whenever the total, currency or language changes. When the market
 * has no snippet settings or the script can't load, `fallback` is Tabby's
 * standard wording (the view shows it instead of the host). Each brand draws
 * the host and the fallback; the snippet itself is Tabby's.
 */
/** The narrowest space Tabby's checkout snippet lays out in without spilling. */
export const TABBY_SNIPPET_MIN_WIDTH = 320;

export function useTabbyCheckoutCard({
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
  // Tabby: the container id must not be "TabbyCard" (it would shadow their constructor).
  const slotId = `tabby-card-slot-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const price = toDecimalString(total, currency);
  // Primitives, not the config object: it is rebuilt on every render, and the
  // snippet must only be rebuilt when one of these values really changes.
  const scriptBase = config?.snippetScriptBase ?? null;
  const publicKey = config?.publicKey ?? "";
  const merchantCode = config?.merchantCode ?? "";
  const tabbyCurrency = config?.currency ?? currency;
  const key = scriptBase ? `${scriptBase}|${publicKey}|${merchantCode}|${price}|${tabbyCurrency}|${lang}` : null;
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  // Tabby's snippet needs TABBY_SNIPPET_MIN_WIDTH px. Where the space is narrower (320 px
  // phones), Tabby's standard sentence is shown instead of a snippet that pushes the page
  // sideways (owner review 2026-12-13: checkout 401 px wide at 375 with Tabby chosen).
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tooNarrow, setTooNarrow] = useState(false);
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") return;
    const measure = (width: number) => setTooNarrow(width > 0 && width < TABBY_SNIPPET_MIN_WIDTH);
    measure(wrap.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => measure(entries[0]?.contentRect.width ?? 0));
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!scriptBase || !key || tooNarrow) return;
    let cancelled = false;
    void loadTabbyCard(scriptBase)
      .then(() => {
        const host = hostRef.current;
        if (cancelled || !host || !window.TabbyCard) return;
        // Tabby renders nothing into an element React created, so it gets its
        // own element, replaced on every rebuild.
        const slot = document.createElement("div");
        slot.id = slotId;
        host.replaceChildren(slot);
        new window.TabbyCard({
          selector: `#${slotId}`,
          currency: tabbyCurrency,
          price,
          lang,
          shouldInheritBg: false,
          publicKey,
          merchantCode,
        });
      })
      .catch(() => {
        if (!cancelled) setFailedKey(key);
      });
    return () => {
      cancelled = true;
    };
  }, [key, scriptBase, publicKey, merchantCode, tabbyCurrency, slotId, price, lang, tooNarrow]);

  const showFallback = !key || failedKey === key || tooNarrow;
  return {
    hostRef,
    /** Wraps both the snippet host and the fallback: its width decides which one shows. */
    wrapRef,
    /** Tabby's standard sentence, when the snippet is not shown; else null. */
    fallback: showFallback ? tabbyFallbackText(total, currency, lang) : null,
  };
}
