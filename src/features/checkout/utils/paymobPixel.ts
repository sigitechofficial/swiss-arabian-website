/** Paymob Pixel (the card form Paymob draws into an element of ours). */

/**
 * The Pixel release checkout uses. Pinned, so a new release cannot change checkout under us.
 * To move to another release: `node scripts/vendor-paymob-pixel.mjs <version>`, then update both
 * constants below (the script prints them).
 */
export const PAYMOB_PIXEL_VERSION = "1.2.10";

/**
 * Served from our own site (public/assets/payments/paymob-pixel), not a public CDN (D217). The file
 * is 1.9 MB; from cdn.jsdelivr.net it once took 62 s and checkout showed "the card form didn't
 * load". Our own address is the same host as the page, so its speed and uptime are ours. Copied
 * unchanged from Paymob's npm package (registry integrity checked by the script).
 */
export const PAYMOB_PIXEL_SRC = `/assets/payments/paymob-pixel/${PAYMOB_PIXEL_VERSION}/main.js`;

/** Subresource integrity of that file: the browser refuses it if a single byte differs. */
export const PAYMOB_PIXEL_INTEGRITY = "sha384-F6sDU0VqY19wOdum9m+x9Lu0Oofjx2ax27IPa0oqPYGRQutGaPhkF53XjJmu/aWm";

export interface PaymobPixelOptions {
  publicKey: string;
  clientSecret: string;
  paymentMethods: string[];
  elementId: string;
  disablePay?: boolean;
  showSaveCard?: boolean;
  forceSaveCard?: boolean;
  /**
   * Pixel's own "Powered by paymob" line under the card form; on unless false. Not in Paymob's
   * README, read from the 1.2.10 source (`showPaymobLogo: e.showPaymobLogo ?? true`). Always
   * false: shoppers never see the gateway (D201).
   */
  showPaymobLogo?: boolean;
  cardValidationChanged?: (isValid: boolean) => void;
  beforePaymentComplete?: () => Promise<boolean>;
  afterPaymentComplete?: (response: unknown) => Promise<void> | void;
  customStyle?: Record<string, unknown>;
}

/** Pixel's constructor and the static calls we use (Pixel README: `updateIntentionData(elementId)`). */
export type PaymobPixelStatic = {
  new (options: PaymobPixelOptions): unknown;
  /** Reads the intention again after it was changed through the API (its amount, UAE-G1181). */
  updateIntentionData?: (elementId?: string) => Promise<unknown>;
};

declare global {
  interface Window {
    Pixel?: PaymobPixelStatic;
  }
}

/**
 * Paymob's API and card-frame addresses for a market's country, as Pixel picks them from the public
 * key's region (`are_` → UAE, `sau_` → KSA, `omn_` → Oman, `egy_` → Egypt). Used only to open the
 * connections early (preconnect), before the checkout has the key.
 */
const PAYMOB_ORIGINS_BY_COUNTRY: Record<string, readonly string[]> = {
  AE: ["https://uae.paymob.com", "https://uae.checkout.paymob.com"],
  SA: ["https://ksa.paymob.com", "https://ksa.checkout.paymob.com"],
  OM: ["https://oman.paymob.com", "https://om.checkout.paymob.com"],
  EG: ["https://accept.paymob.com", "https://eg.checkout.paymob.com"],
};

/**
 * The checkout offers a Paymob card: Pixel's script starts loading and the connections to Paymob open
 * now, while the shopper fills in the address, not when the card form mounts (UAE-G1181). Safe to call
 * again: the script and each preconnect are added once.
 */
export function warmUpPaymob(countryCode: string | null | undefined): void {
  if (typeof document === "undefined") return;
  // A failure here is handled where the card form waits for the script (it retries and says so).
  loadPaymobPixel().promise.catch(() => undefined);
  for (const origin of PAYMOB_ORIGINS_BY_COUNTRY[(countryCode ?? "").toUpperCase()] ?? []) {
    if (document.head.querySelector(`link[rel="preconnect"][href="${origin}"]`)) continue;
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = origin;
    link.crossOrigin = "anonymous";
    document.head.appendChild(link);
  }
}

/** Longest the card waits for the form to read the placed order; it is then paid without. */
export const PLACED_ORDER_READ_LIMIT_MS = 6_000;

/**
 * The order was just placed: the server gave Paymob its number, products and the shopper's phone and
 * address, and Paymob made a new payment key with them. The open form reads that key (same card
 * frame, the typed card stays), else the payment carries what was known when checkout opened.
 * Only what Paymob's record says depends on it, so it never fails and never holds the payment
 * longer than the limit: the key the form already has still pays.
 */
export async function readPlacedOrder(elementId: string): Promise<void> {
  let timer: number | undefined;
  try {
    await Promise.race([
      window.Pixel?.updateIntentionData?.(elementId),
      new Promise<void>((resolve) => {
        timer = window.setTimeout(resolve, PLACED_ORDER_READ_LIMIT_MS);
      }),
    ]);
    // Pixel hands the new key to its card frame when it has drawn again.
    await new Promise<void>((resolve) => window.setTimeout(resolve, 50));
  } catch {
    // Paid with the key the form has.
  } finally {
    window.clearTimeout(timer);
  }
}

/** A retry after a failed load: drop the failed script tag so the next load adds it again. */
export function resetPaymobPixel(): void {
  if (typeof window === "undefined" || window.Pixel) return;
  document.querySelector("script[data-paymob-pixel]")?.remove();
}

/**
 * Adds the Pixel script once and waits for it. Resolves when the script has run and
 * `window.Pixel` exists; rejects only when the script cannot load (network error, wrong file).
 * No deadline: a slow download still arrives, and the card form then appears by itself. Before,
 * a 15 s deadline turned a slow download into a failure for good (D217). The page's own limit
 * (CARD_FORM_LIMIT_MS) tells the shopper it is taking long, without stopping the load.
 */
export function loadPaymobPixel(): { promise: Promise<void>; cancel: () => void } {
  if (typeof window === "undefined" || window.Pixel) {
    return { promise: Promise.resolve(), cancel: () => undefined };
  }

  let script = document.querySelector<HTMLScriptElement>("script[data-paymob-pixel]");
  if (!script) {
    script = document.createElement("script");
    script.src = PAYMOB_PIXEL_SRC;
    script.integrity = PAYMOB_PIXEL_INTEGRITY;
    script.type = "module";
    script.async = true;
    script.dataset.paymobPixel = "loading";
    const tag = script;
    tag.addEventListener("load", () => (tag.dataset.paymobPixel = "loaded"), { once: true });
    tag.addEventListener("error", () => (tag.dataset.paymobPixel = "failed"), { once: true });
    document.head.appendChild(tag);
  }

  const tag = script;
  let stop = () => undefined as void;
  const promise = new Promise<void>((resolve, reject) => {
    const settle = () => {
      if (tag.dataset.paymobPixel === "loading") return false;
      if (tag.dataset.paymobPixel === "loaded" && window.Pixel) resolve();
      else reject(new Error("Paymob Pixel did not load"));
      return true;
    };
    if (settle()) return;
    const onDone = () => {
      stop();
      settle();
    };
    tag.addEventListener("load", onDone);
    tag.addEventListener("error", onDone);
    stop = () => {
      tag.removeEventListener("load", onDone);
      tag.removeEventListener("error", onDone);
    };
  });
  return { promise, cancel: () => stop() };
}

/**
 * What Pixel 1.2.10 keeps per form (read from its source; the release is pinned, PAYMOB_PIXEL_VERSION):
 * `Pixel._instances[elementId]` with `_error` (its intention request was refused: it then draws its
 * own English error box) and `_root` (the React root it drew into our element).
 */
type PixelInstanceInternals = { _error?: unknown; _root?: { unmount?: () => void } | null };
type PixelInternals = { _instances?: Record<string, PixelInstanceInternals | undefined> };

function pixelInstance(elementId: string): PixelInstanceInternals | undefined {
  if (typeof window === "undefined" || !window.Pixel) return undefined;
  return (window.Pixel as unknown as PixelInternals)._instances?.[elementId];
}

/** Pixel's own failure for this form (its request for the payment was refused), or null. */
export function paymobPixelError(elementId: string): string | null {
  const error = pixelInstance(elementId)?._error;
  return error ? String(error) : null;
}

/**
 * Takes the form in `elementId` down: unmounts Pixel's React root (its listeners, `payFromOutside`
 * included, go with it), forgets the instance and empties the element. Before, a retry only
 * emptied the element and the old form's root stayed alive behind the new one.
 */
export function disposePaymobPixel(elementId: string): void {
  if (typeof window === "undefined") return;
  const instance = pixelInstance(elementId);
  try {
    instance?._root?.unmount?.();
  } catch {
    // Already gone: nothing to take down.
  }
  const instances = (window.Pixel as unknown as PixelInternals | undefined)?._instances;
  if (instances && instances[elementId] === instance) delete instances[elementId];
  document.getElementById(elementId)?.replaceChildren();
}
