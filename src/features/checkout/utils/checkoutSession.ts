/** Browser-storage helpers for the checkout → order → payment lifecycle. */

const CHECKOUT_SESSION_KEY = "sa_checkout_session_id";
const ORDER_ID_KEY = "sa_order_id";
const ORDER_NUMBER_KEY = "sa_order_number";

const ZONE_PAYMENT_METHOD_ID_KEY = "sa_zone_payment_method_id";
const PAYMENT_METHOD_ID_KEY = "sa_payment_method_id";
const PAYMENT_PROVIDER_CODE_KEY = "sa_payment_provider_code";
const PAYMENT_TRANSACTION_ID_KEY = "sa_payment_transaction_id";
const PAY_ATTEMPT_KEY = "sa_pay_attempt";
const STRIPE_CLIENT_SECRET_KEY = "sa_stripe_client_secret";
const STRIPE_PUBLISHABLE_KEY_KEY = "sa_stripe_publishable_key";
const PAYMOB_CLIENT_SECRET_KEY = "sa_paymob_client_secret";
const PAYMOB_PUBLIC_KEY_KEY = "sa_paymob_public_key";
const CARD_PAYMENT_ORDER_ID_KEY = "sa_card_payment_order_id";

function read(storage: "local" | "session", key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return (storage === "local" ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function write(storage: "local" | "session", key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    (storage === "local" ? localStorage : sessionStorage).setItem(key, value);
  } catch {
    // Storage blocked — the flow still works for this page view.
  }
}

function remove(storage: "local" | "session", key: string): void {
  if (typeof window === "undefined") return;
  try {
    (storage === "local" ? localStorage : sessionStorage).removeItem(key);
  } catch {
    // ignore
  }
}

// ─── Checkout session (sessionStorage — tab-scoped) ─────────────────────────

export const getStoredCheckoutSessionId = () => read("session", CHECKOUT_SESSION_KEY);
export const storeCheckoutSessionId = (id: string) =>
  write("session", CHECKOUT_SESSION_KEY, id);
export const clearCheckoutSessionId = () => remove("session", CHECKOUT_SESSION_KEY);

// ─── Order (localStorage — survives the gateway redirect) ───────────────────

/**
 * How long this device keeps a placed order's keys (D148): the server lets the placing device open
 * a guest order for the same day (`GUEST_ORDER_DEVICE_ACCESS_MS`), long enough to pay, come back
 * from a payment page and read the confirmation. After that the order opens with the order
 * email's link or the checkout email / phone, and nothing on the device points at it.
 */
export const DEVICE_ORDER_KEEP_MS = 24 * 60 * 60 * 1000;

/** A value kept with the time it was stored; one older than `DEVICE_ORDER_KEEP_MS` is gone. */
export function writeKept(storage: "local" | "session", key: string, value: string): void {
  write(storage, key, JSON.stringify({ v: value, at: Date.now() }));
}

export function readKept(storage: "local" | "session", key: string): string | null {
  const raw = read(storage, key);
  if (raw == null) return null;
  try {
    const parsed = JSON.parse(raw) as { v?: unknown; at?: unknown };
    if (
      typeof parsed.v === "string" &&
      typeof parsed.at === "number" &&
      Date.now() - parsed.at <= DEVICE_ORDER_KEEP_MS
    ) {
      return parsed.v;
    }
  } catch {
    // A value from an older build (no time kept): treated as expired.
  }
  remove(storage, key);
  return null;
}

export const getStoredOrderId = () => readKept("local", ORDER_ID_KEY);
export const storeOrderId = (id: string) => writeKept("local", ORDER_ID_KEY, id);

export const getStoredOrderNumber = () => readKept("local", ORDER_NUMBER_KEY);
export const storeOrderNumber = (number: string) =>
  writeKept("local", ORDER_NUMBER_KEY, number);

/** The payment return no longer needs the placed order: forget it on this device (D148). */
export function clearStoredOrder(): void {
  remove("local", ORDER_ID_KEY);
  remove("local", ORDER_NUMBER_KEY);
}

const ORDER_PROOF_PREFIXES = ["sa_order_proof_", "sa_order_token_", "sa_order_contact_"];

function removeByPrefix(storage: "local" | "session", prefixes: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const store = storage === "local" ? localStorage : sessionStorage;
    const keys: string[] = [];
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (key && prefixes.some((prefix) => key.startsWith(prefix))) keys.push(key);
    }
    keys.forEach((key) => store.removeItem(key));
  } catch {
    // ignore
  }
}

/**
 * Sign-in and sign-out (D148): nothing this device kept about a checkout or a placed order stays
 * for the next person: the checkout in progress, the order a payment return was waiting for, the
 * payment attempt and every guest order proof.
 */
export function clearDeviceOrderData(): void {
  remove("session", CHECKOUT_SESSION_KEY);
  clearPaymentState();
  removeByPrefix("local", ORDER_PROOF_PREFIXES);
  removeByPrefix("session", ORDER_PROOF_PREFIXES);
}

// ─── Payment attempt (sessionStorage) ───────────────────────────────────────

export const storeZonePaymentMethodId = (id: string) =>
  write("session", ZONE_PAYMENT_METHOD_ID_KEY, id);
export const getStoredZonePaymentMethodId = () =>
  read("session", ZONE_PAYMENT_METHOD_ID_KEY);

export const storePaymentMethodId = (id: string) =>
  write("session", PAYMENT_METHOD_ID_KEY, id);
export const getStoredPaymentMethodId = () => read("session", PAYMENT_METHOD_ID_KEY);

/** Provider of the chosen method, so a retry sends the gateway back to the right return page. */
export const storePaymentProviderCode = (code: string) =>
  write("session", PAYMENT_PROVIDER_CODE_KEY, code);
export const getStoredPaymentProviderCode = () =>
  read("session", PAYMENT_PROVIDER_CODE_KEY);

export const storePaymentTransactionId = (id: string) =>
  write("session", PAYMENT_TRANSACTION_ID_KEY, id);
export const getStoredPaymentTransactionId = () =>
  read("session", PAYMENT_TRANSACTION_ID_KEY);

/**
 * This tab started the order's payment: opening checkout here means the shopper left that payment
 * (Back from the provider's page, a reload). The payment id is kept per tab, the order id is not.
 */
export const paymentStartedInThisTab = (orderId: string) =>
  Boolean(getStoredPaymentTransactionId()) && getStoredOrderId() === orderId;

/** This tab started a payment it has not finished: checkout gets the held bag back before it begins. */
export const paymentLeftOpenInThisTab = () =>
  Boolean(getStoredPaymentTransactionId() && getStoredOrderId());

/** Feeds the idempotency key `pay-{orderId}-{attempt}`; starts at 1. */
export function getPayAttempt(): number {
  const n = Number(read("session", PAY_ATTEMPT_KEY) ?? "1");
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/** A new order starts its own attempt count. */
export const resetPayAttempt = () => write("session", PAY_ATTEMPT_KEY, "1");

/** A gateway session is single-use — retries need a fresh idempotency key. */
export function incrementPayAttempt(): number {
  const next = getPayAttempt() + 1;
  write("session", PAY_ATTEMPT_KEY, String(next));
  return next;
}

/**
 * The payment is over (paid and on its way to the confirmation, or back to checkout): its attempt
 * state goes, and so does the order the payment return was waiting for (D148): the confirmation
 * page is addressed by the order id, so nothing on the device need point at the order any more.
 */
export function clearPaymentState(): void {
  clearStoredOrder();
  remove("session", ZONE_PAYMENT_METHOD_ID_KEY);
  remove("session", PAYMENT_METHOD_ID_KEY);
  remove("session", PAYMENT_PROVIDER_CODE_KEY);
  remove("session", PAYMENT_TRANSACTION_ID_KEY);
  remove("session", PAY_ATTEMPT_KEY);
  remove("session", STRIPE_CLIENT_SECRET_KEY);
  remove("session", STRIPE_PUBLISHABLE_KEY_KEY);
  remove("session", PAYMOB_CLIENT_SECRET_KEY);
  remove("session", PAYMOB_PUBLIC_KEY_KEY);
  remove("session", CARD_PAYMENT_ORDER_ID_KEY);
}

/**
 * The order this tab's card form pays, kept beside its client secret. `getStoredOrderId` is shared
 * by all tabs, so it may name an order placed in another one (or nothing, once that one is paid).
 */
export const storeCardPaymentOrderId = (id: string) =>
  writeKept("session", CARD_PAYMENT_ORDER_ID_KEY, id);
export const getCardPaymentOrderId = () =>
  readKept("session", CARD_PAYMENT_ORDER_ID_KEY) ?? getStoredOrderId();

// ─── Stripe (sessionStorage only — never localStorage, never logged) ────────

export const storeStripeClientSecret = (secret: string) =>
  write("session", STRIPE_CLIENT_SECRET_KEY, secret);
export const getStoredStripeClientSecret = () => read("session", STRIPE_CLIENT_SECRET_KEY);
export const clearStripeClientSecret = () => remove("session", STRIPE_CLIENT_SECRET_KEY);

/** Not a secret — it comes back on the initiate response. */
export const storeStripePublishableKey = (key: string) =>
  write("session", STRIPE_PUBLISHABLE_KEY_KEY, key);
export const getStoredStripePublishableKey = () =>
  read("session", STRIPE_PUBLISHABLE_KEY_KEY);

/** Paymob Pixel tokens — session only, same rules as the Stripe client secret. */
export const storePaymobClientSecret = (secret: string) =>
  write("session", PAYMOB_CLIENT_SECRET_KEY, secret);
export const getStoredPaymobClientSecret = () => read("session", PAYMOB_CLIENT_SECRET_KEY);

export const storePaymobPublicKey = (key: string) =>
  write("session", PAYMOB_PUBLIC_KEY_KEY, key);
export const getStoredPaymobPublicKey = () => read("session", PAYMOB_PUBLIC_KEY_KEY);

