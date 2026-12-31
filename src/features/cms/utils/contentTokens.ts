/**
 * Values the admin may name in any shopper text it writes (announcement bar, site pages and
 * policies, FAQ answers, homepage text sections, SEO texts), filled from the market's own settings
 * so the text never states a different amount or delivery time than the shop (QA-60c, B13-4):
 *
 * - `{freeDeliveryThreshold}`: the standard delivery method's free-delivery threshold, as money.
 * - `{deliveryFee}`: the standard delivery method's fee below that threshold, as money
 *   ("AED 15 to AED 50 by weight" when the market prices delivery by weight).
 * - `{deliveryDays}`: the standard delivery method's estimate ("2–5", "3"), from Markets → shipping
 *   (estimatedMinDays / estimatedMaxDays), formatted like every other delivery estimate
 *   (`lib/format/deliveryDays`). The admin writes the words around it
 *   ("Delivered in {deliveryDays} working days"). Days on which no order leaves are counted, as on
 *   the product page.
 * - `{returnWindowDays}` / `{exchangeWindowDays}`: the return and exchange windows in days from the
 *   market's after-sales policy (Admin → After-sales), the numbers the product page and the return
 *   terms say (UAE-G1233: the bar said "Easy 7-day returns" by hand while the policy said 14). The
 *   backend refuses a typed window on save, so the token is the only way to state one.
 *
 * - `{orderCutoff}`: the standard delivery method's order cut-off time ("3:00 PM"), from Markets →
 *   shipping, in the page's clock style: "Order before {orderCutoff} for same-day dispatch" always says
 *   the time the product page and the shipping page count with (owner 2027-01-01).
 * - `{refundDays}`: working days until the customer's bank shows a refund, from when we send it
 *   ("5–10"); `{cancelWindow}`: how long customers can cancel an order themselves, with its unit
 *   ("30 minutes"). Both from the same policy (ST-56).
 *
 * `{offer:AED 100}`: a special offer's own free-delivery amount, marked by staff in the admin; it is
 * shown as written ("AED 100").
 *
 * A value the market does not have never shows as "{deliveryDays}":
 * - a short message (announcement bar) naming it is left out (it would promise what the shop
 *   doesn't offer);
 * - in longer text, the sentence naming it is left out and the rest stays.
 * Text in braces that is not one of these tokens stays as written.
 */
export const CONTENT_TOKENS = [
  "freeDeliveryThreshold",
  "deliveryFee",
  "deliveryDays",
  "orderCutoff",
  "returnWindowDays",
  "exchangeWindowDays",
  "refundDays",
  "cancelWindow",
] as const;

export type ContentToken = (typeof CONTENT_TOKENS)[number];
export type ContentTokenValues = Partial<Record<ContentToken, string | null>>;

const TOKEN = /\{(\w+)\}/g;
/** Whether a text names any token or special offer (no state, unlike the global TOKEN). */
const HAS_TOKEN = /\{(?:\w+|offer:[^{}<>]{1,60})\}/;
const OFFER_MARK = /\{offer:([^{}<>]{1,60})\}/g;
/** Before the text is cut into sentences: an amount may hold a full stop ("د.إ. 100"). */
const showOffers = (text: string) => text.replace(OFFER_MARK, "$1");

function isToken(name: string): name is ContentToken {
  return (CONTENT_TOKENS as readonly string[]).includes(name);
}

/** Whether the text names a token the market has no value for. */
export function namesMissingToken(text: string, values: ContentTokenValues): boolean {
  for (const match of text.matchAll(TOKEN)) {
    const name = match[1];
    if (isToken(name) && !values[name]) return true;
  }
  return false;
}

function fill(text: string, values: ContentTokenValues): string {
  return text.replace(TOKEN, (match, name: string) => (isToken(name) && values[name] ? (values[name] as string) : match));
}

/**
 * A short message with its tokens filled; null when it names a value the market does not have
 * (the message is not shown).
 */
export function fillContentMessage(message: string, values: ContentTokenValues): string | null {
  if (namesMissingToken(message, values)) return null;
  return fill(showOffers(message), values);
}

/**
 * Abbreviations whose full stop does not end a sentence (English, French; Arabic writes none).
 * Compared lower-case, with their dots.
 */
const ABBREVIATIONS = new Set([
  "e.g.", "i.e.", "etc.", "approx.", "incl.", "vs.", "no.", "nos.", "mr.", "mrs.", "ms.", "dr.", "st.",
  "p.", "ex.", "env.", "cf.", "m.", "mme.", "mlle.", "n°.", "art.",
]);

/**
 * The text cut into sentences, each with its own trailing spaces, so joining them gives the text
 * back. A sentence ends at . ! ? ؟ … followed by a space (or the end), or at a line break. Not at a
 * decimal point (no space after it), not after a known abbreviation ("e.g."), and never at the
 * Arabic comma ، (a pause, not an end).
 */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  let from = 0;
  const end = /([.!?؟…]+)(\s+|$)|\n+/gu;
  for (const match of text.matchAll(end)) {
    const stop = match.index + match[0].length;
    if (match[1]?.startsWith(".") && match[1] === ".") {
      const word = text.slice(from, match.index + 1).split(/\s+/).pop()?.toLowerCase() ?? "";
      if (ABBREVIATIONS.has(word)) continue;
    }
    out.push(text.slice(from, stop));
    from = stop;
  }
  if (from < text.length) out.push(text.slice(from));
  return out.filter(Boolean);
}

/** Plain text: every sentence naming a missing value is left out, the rest is filled. */
export function fillContentText(text: string, values: ContentTokenValues): string {
  if (!HAS_TOKEN.test(text)) return text;
  const kept = splitSentences(showOffers(text))
    .filter((sentence) => !namesMissingToken(sentence, values))
    .map((sentence) => fill(sentence, values));
  return kept.join("").replace(/[ \t]{2,}/g, " ").trim();
}

/** Elements that hold sentences: the smallest unit hidden when a sentence cannot be cut cleanly. */
const BLOCK = /<(p|li|h[1-6]|td|th|dd|dt|blockquote|figcaption|div)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
const plainOf = (html: string) => html.replace(/<[^>]+>/g, "");

/** Fills present tokens in the text between tags; tags and attributes are never changed. */
function fillRuns(html: string, values: ContentTokenValues): string {
  return html.replace(/>([^<]+)</g, (whole, run: string) => (HAS_TOKEN.test(run) ? `>${fill(run, values)}<` : whole));
}

/**
 * One block's inner HTML with its sentences naming a missing value left out; null when such a
 * sentence crosses markup (a link, bold…) and cannot be cut out whole: the caller then drops the block.
 */
function fillBlock(inner: string, values: ContentTokenValues): string | null {
  if (!namesMissingToken(plainOf(inner), values)) return fillRuns(inner, values);
  const targets = splitSentences(plainOf(inner)).filter((sentence) => namesMissingToken(sentence, values));
  let html = `>${inner}<`;
  for (const target of targets) {
    const wanted = target.trim();
    let removed = false;
    html = html.replace(/>([^<]+)</g, (whole, run: string) => {
      if (removed || !run.includes(wanted)) return whole;
      removed = true;
      return `>${run.replace(wanted, "").replace(/[ \t]{2,}/g, " ")}<`;
    });
    if (!removed) return null;
  }
  return fillRuns(html, values).slice(1, -1);
}

/**
 * Rich text (HTML): a sentence naming a missing value is left out when it sits whole in one text
 * run; when it crosses markup, the smallest block holding it (paragraph, list item, heading…) is
 * left out instead, never part of a sentence. Present values are filled; markup is never changed.
 */
export function fillContentHtml(html: string, values: ContentTokenValues): string {
  if (!HAS_TOKEN.test(html)) return html;
  const filled = showOffers(html).replace(BLOCK, (whole, tag: string, attrs: string | undefined, inner: string) => {
    const next = fillBlock(inner, values);
    return next == null ? "" : `<${tag}${attrs ?? ""}>${next}</${tag}>`;
  });
  // Text outside any block (a bare sentence): plain-text rule, run by run.
  const loose = filled.replace(/(^|>)([^<]+)(?=<|$)/g, (whole, lead: string, run: string) =>
    HAS_TOKEN.test(run) ? `${lead}${fillContentText(run, values)}` : whole,
  );
  return loose.replace(/<(p|li|h[1-6]|td|th|dd|dt|blockquote|figcaption)(\s[^>]*)?>\s*<\/\1>/gi, "");
}

/** Whether anything in the data names a token: most text does not, and is then left as it is. */
export function namesToken(data: unknown): boolean {
  return HAS_TOKEN.test(JSON.stringify(data) ?? "");
}

/** Every string inside section data (any depth), filled as plain text. */
export function fillContentData<T>(data: T, values: ContentTokenValues): T {
  if (typeof data === "string") {
    return (/<[a-z][^>]*>/i.test(data) ? fillContentHtml(data, values) : fillContentText(data, values)) as T;
  }
  if (Array.isArray(data)) return data.map((item) => fillContentData(item, values)) as T;
  if (data && typeof data === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) out[key] = fillContentData(value, values);
    return out as T;
  }
  return data;
}
