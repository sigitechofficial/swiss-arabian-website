"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useHydrated } from "@/hooks/useHydrated";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import { tabbyLang } from "@/features/checkout/utils/tabby";
import { tabbyPromoConfig, type TabbyPromoSource } from "./tabbyPromo";
import { toDecimalString } from "@/lib/format/money";

type TabbyPromoOptions = {
  selector: string;
  currency: string;
  price: string;
  lang: "en" | "ar";
  source: TabbyPromoSource;
  shouldInheritBg?: boolean;
  publicKey: string;
  merchantCode: string;
};

declare global {
  interface Window {
    TabbyPromo?: new (options: TabbyPromoOptions) => unknown;
  }
}

const LOAD_TIMEOUT_MS = 8000;
/** No answer by now: the slot collapses. */
const EMPTY_AFTER_MS = 4000;
/** Until now a late answer still opens it again. */
const GIVE_UP_AFTER_MS = 20000;

/** Loads Tabby's `tabby-promo.js` once per Tabby host. */
function loadTabbyPromo(scriptBase: string): Promise<void> {
  if (window.TabbyPromo) return Promise.resolve();
  const src = `${scriptBase}/tabby-promo.js`;
  let script = document.querySelector<HTMLScriptElement>(`script[data-tabby-promo="${src}"]`);
  if (!script) {
    script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.tabbyPromo = src;
    document.head.appendChild(script);
  }
  const element = script;
  return new Promise<void>((resolve, reject) => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      if (window.TabbyPromo) {
        window.clearInterval(timer);
        resolve();
      } else if (Date.now() - started > LOAD_TIMEOUT_MS) {
        window.clearInterval(timer);
        reject(new Error("Tabby promo did not load"));
      }
    }, 100);
    element.addEventListener(
      "error",
      () => {
        window.clearInterval(timer);
        reject(new Error("Tabby promo failed to load"));
      },
      { once: true },
    );
  });
}

/**
 * Tabby's official promo snippet for a price (product page) or a bag total
 * (cart, mini cart). Nothing where the market has no Tabby, and nothing if
 * Tabby's script can't load: never home-made plan text in its place.
 * The container id is ours (Tabby: never `TabbyPromo` / `TabbyCard`).
 */
export function TabbyPromoSnippet({
  amount,
  currency,
  source,
  className,
}: {
  amount: number;
  currency: string;
  source: TabbyPromoSource;
  className?: string;
}) {
  const hydrated = useHydrated();
  const lang = tabbyLang(useShopLocale());
  const config = tabbyPromoConfig(useSiteIntegrations().paymentPromos.tabby, amount, currency);
  const id = `tabby-promo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [failed, setFailed] = useState(false);
  // Tabby leaves its box empty for a price outside its own range: then the slot collapses instead
  // of keeping an empty 56px gap under the price (QA-77). "filled" once it drew something.
  const [answer, setAnswer] = useState<"waiting" | "filled" | "empty">("waiting");
  // Tabby's script and its API call wait until the snippet is near the screen (UAE-G933: every
  // product view called Tabby at load; a crawl got 429s on a third of the pages).
  const hostRef = useRef<HTMLDivElement>(null);
  // Without IntersectionObserver (old browsers) it loads at once, as before.
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");
  // Tabby takes a decimal string in major units with the currency's decimals ("9.500" KWD).
  const price = toDecimalString(amount, currency);
  // A new price (another size) waits for Tabby's new answer.
  const [answerFor, setAnswerFor] = useState(price);
  if (answerFor !== price) {
    setAnswerFor(price);
    setAnswer("waiting");
  }
  const publicKey = config?.publicKey;
  const merchantCode = config?.merchantCode;
  const scriptBase = config?.scriptBase;
  const code = config?.currency;

  useEffect(() => {
    const host = hostRef.current;
    if (near || !host) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [near, hydrated, config]);

  useEffect(() => {
    if (!near || !hydrated || !publicKey || !merchantCode || !scriptBase || !code) return;
    let cancelled = false;
    const cleanups: Array<() => void> = [];
    loadTabbyPromo(scriptBase)
      .then(() => {
        const host = document.getElementById(id);
        if (cancelled || !window.TabbyPromo || !host) return;
        host.innerHTML = "";
        new window.TabbyPromo({
          selector: `#${id}`,
          currency: code,
          price,
          lang,
          source,
          shouldInheritBg: false,
          publicKey,
          merchantCode,
        });
        // Drew something a shopper can see: filled. Nothing within a few seconds: empty, and the slot
        // opens again if a slow answer still comes. Asked on a timer because a MutationObserver does
        // not see changes inside Tabby's shadow root.
        const started = Date.now();
        const timer = window.setInterval(() => {
          const waited = Date.now() - started;
          if (tabbyDrewContent(host)) {
            setAnswer("filled");
            window.clearInterval(timer);
            return;
          }
          if (waited >= EMPTY_AFTER_MS) setAnswer("empty");
          if (waited >= GIVE_UP_AFTER_MS) window.clearInterval(timer);
        }, 250);
        cleanups.push(() => window.clearInterval(timer));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      for (const cleanup of cleanups) cleanup();
    };
  }, [near, hydrated, id, price, lang, source, publicKey, merchantCode, scriptBase, code]);

  if (!hydrated || !config || failed) return null;
  // The snippet's height is kept while it loads, so nothing under it moves when it appears; an
  // empty answer collapses it (no gap, no margin).
  return (
    <div
      ref={hostRef}
      id={id}
      className={answer === "empty" ? "hidden" : `${answer === "waiting" ? "min-h-14" : ""} ${className ?? ""}`}
      data-tabby-promo={source}
    />
  );
}

/** What a shopper can read in `root`, inside open shadow roots too; never style or script source. */
function readableText(root: Node): string {
  let text = "";
  for (const node of root.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) text += node.textContent ?? "";
    if (!(node instanceof Element) || node.tagName === "STYLE" || node.tagName === "SCRIPT") continue;
    text += readableText(node);
    if (node.shadowRoot) text += readableText(node.shadowRoot);
  }
  return text.trim();
}

/**
 * Whether Tabby's widget drew something a shopper can see: text, or a picture / frame with a size.
 * Tabby draws inside a shadow root (Dec 2026), which `textContent` and `querySelectorAll` do not
 * reach: the slot was taken for empty and hidden seconds after the message showed. In there only
 * text counts, because its loading state already shows the Tabby logo.
 * Not "any element with height": for an amount outside Tabby's range it leaves an empty portal span
 * that still takes ~107px (Sapil bag, Azure QA-98: a 135px gap between "Includes VAT" and Checkout),
 * which the height test took for content, so the slot never collapsed.
 */
export function tabbyDrewContent(host: HTMLElement): boolean {
  if (readableText(host)) return true;
  return [...host.querySelectorAll("img, svg, iframe, canvas, video, object")].some((node) => {
    const element = node as HTMLElement;
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0;
  });
}
