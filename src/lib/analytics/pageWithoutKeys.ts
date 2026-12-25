/** Steps of a checkout that say where the shopper was and open nothing. */
const CHECKOUT_STEPS =
  /^(information|shipping|payment|processing|review|recover|stock-problems|thank[-_]you)$/i;
/** A language as Shopify writes it, also after a checkout's key: `ar`, `ar-ae`. */
const LANGUAGE = /^([a-z]{2})(-[a-z]{2,4})?$/i;
/** What stands before a page: our market (`~KSA`), a language, Shopify's number of the store. */
const BEFORE_PAGE = [/^~[a-z0-9_-]+$/i, LANGUAGE, /^\d+$/];

/** Pages opened by a key alone: the first part names them, everything after it goes. */
const KEY_PAGES = /^(orders?|carts|gift_cards|invoices)$/i;
/** Our pages of one order, review or subscription, with the name of what stood there. */
const NAMED_PAGES: Readonly<Record<string, string>> = {
  review: "[token]",
  "order-confirmation": "[orderId]",
  track: "[orderNumber]",
};
const NAMED_ACCOUNT_PAGES: Readonly<Record<string, string>> = {
  orders: "[id]",
  subscription: "[id]",
};
/** Pages of the account, Shopify's and ours; anything else after `/account` can be a code. */
const ACCOUNT_PAGES = new Set(
  (
    "activate addresses employee-benefits invalid_token login logout membership multipass orders payments " +
    "profile recover register reset returns reviews rewards saved security subscription unsubscribe wishlist"
  ).split(" "),
);
/** An app's page keeps its words (`/apps/search-result`); the first part that can be a code ends it. */
const APP_PAGES = /^(apps|tools|a|checkout|payments|customer_authentication|digital_wallets)$/i;
const WORD = /^[a-z]{1,15}(?:[-_][a-z]{1,15})*$/;
/** Pages whose address is their name, whatever it looks like. */
const PUBLIC_PAGES = /^(products|collections|pages|blogs?|categories|policies|search|cdn)$/i;
/** A part that is a key wherever it stands: a uuid, a long hash, a long mixed code, a signed token, an e-mail address. */
const KEY =
  /^(?:[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}|[0-9a-fA-F]{24,}|eyJ[\w.-]{20,}|(?=\S*\d)(?=\S*[a-z])(?=\S*[A-Z])[A-Za-z0-9_]{20,}|\S+@\S+\.[a-zA-Z]{2,})$/;
/** An e-mail address is never a page's name. */
const EMAIL = /^\S+@\S+\.[a-z]{2,}$/i;
/** What can stand around or beside a key when a link is copied out of a text: blanks, marks, brackets, quotes. */
const BESIDE_KEY = /[\s,;!?'"`()<>[\]{}|=&*\u00ab\u00bb\u2018-\u201f\u2039\u203a\u200b-\u200f\u202a-\u202e\u2060-\u2069]+/;
const AT_THE_ENDS = /^[.:~_-]+|[.:~_-]+$/g;
const holds = (key: RegExp, part: string) =>
  key.test(part) || part.split(BESIDE_KEY).some((p) => key.test(p.replace(AT_THE_ENDS, "")));

/**
 * UAE-G1390: a page address without what can open one shopper's order, review, account, cart or checkout, so a key
 * never leaves the browser in our visit counting: `/ar/review/<token>` is sent as `/ar/review/[token]`. Old Shopify
 * addresses are cut too: shoppers still open them from old e-mails.
 *
 * The backend applies the same rule to whatever it receives (sigi backend, src/common/utils/page-path-without-keys.ts):
 * change both together. An address without a key comes back as it is, its letters decoded once; a query never does.
 */
export function pagePathWithoutKeys(address: string): string {
  const path = address
    .replace(/[?#][\s\S]*$/, "")
    .replace(/\/{2,}/g, "/")
    .split("/")
    .map(decodedOnce)
    .join("/");
  // An encoded "/", "?" or "#" can hide a page with a key: read as the browser's address it stands for.
  if (/[?#]/.test(path) || path.split("/").length > slashesOf(address)) return pagePathWithoutKeys(path);

  // Read without blanks around a part: a key stays a key with `%20` behind it.
  const parts = path
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
  let start = 0;
  for (const before of BEFORE_PAGE) if (parts.length > start && before.test(parts[start])) start += 1;
  const page = parts.slice(start);
  const cut = pageWithoutKeys(page);
  if (!cut) return path;
  const before = parts.slice(0, start);
  // A checkout names its language after the key.
  if (!before.length && cut.language) before.push(cut.language);
  return `/${[...before, ...cut.page].join("/")}`;
}

const slashesOf = (address: string) =>
  address
    .replace(/[?#][\s\S]*$/, "")
    .replace(/\/{2,}/g, "/")
    .split("/").length;

function decodedOnce(part: string): string {
  if (!part.includes("%")) return part;
  try {
    const decoded = decodeURIComponent(part);
    // Still encoded inside, or nothing an address can hold: it stays as it came, so a second read changes nothing.
    return /[%\\\u0000-\u001f\u007f]/.test(decoded) ? part : decoded;
  } catch {
    return part;
  }
}

/** The page's parts without its key, or null when it has none. */
function pageWithoutKeys(page: string[]): { page: string[]; language?: string } | null {
  const [first, ...rest] = page;
  if (!first || !rest.length) return null;
  const name = first.toLowerCase();

  if (name === "checkouts") {
    // The first parts are the kind of checkout and the key: only what follows a key can be a language.
    const language = rest
      .slice(1)
      .map((p) => LANGUAGE.exec(p)?.[1].toLowerCase())
      .find((l) => l);
    const step = rest.find((p) => CHECKOUT_STEPS.test(p))?.toLowerCase();
    return {
      page: step ? [first, step] : [first],
      ...(language && language !== "en" ? { language } : {}),
    };
  }
  if (KEY_PAGES.test(first)) return { page: [first] };
  // A shared cart opens that cart; `/cart/add` or a link that fills one (`/cart/<variant>:<number>`) opens nothing.
  if (name === "cart" && rest[0].toLowerCase() === "c") return { page: [first] };
  if (name in NAMED_PAGES) return { page: [first, NAMED_PAGES[name], ...returnStep(rest)] };
  if (name === "account") {
    const [second, ...after] = rest;
    const known = second.toLowerCase();
    if (!ACCOUNT_PAGES.has(known)) return { page: [first] };
    if (!after.length) return null;
    if (known in NAMED_ACCOUNT_PAGES)
      return {
        page: [first, second, NAMED_ACCOUNT_PAGES[known], ...returnStep(after)],
      };
    return {
      page: ACCOUNT_PAGES.has(after[0].toLowerCase()) ? [first, second, after[0]] : [first, second],
    };
  }
  if (APP_PAGES.test(first)) {
    const code = rest.findIndex((p, i) => i > 2 || !WORD.test(p));
    return code < 0 ? null : { page: [first, ...rest.slice(0, code)] };
  }
  const key = rest.findIndex((p) => holds(PUBLIC_PAGES.test(first) ? EMAIL : KEY, p));
  return key < 0 ? null : { page: [first, ...rest.slice(0, key), "[key]"] };
}

/** Our return page of an order stands after its number. */
const returnStep = (rest: string[]) => (rest[1]?.toLowerCase() === "return" ? ["return"] : []);
