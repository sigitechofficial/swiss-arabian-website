/**
 * What the shopper was doing when the shop asked them to sign in (D96), kept for that one sign-in
 * and finished once they are signed in, on both brands. Before this the wishlist heart sent a guest
 * to sign in and back, and the product was never saved: the shopper had to find it and tap again.
 *
 * Kept in this tab's session storage for 30 minutes: a sign-in abandoned and finished much later,
 * or in another tab, does not act on its own.
 */
export type SignInIntent = { kind: "wishlistAdd"; productId: string };

type Stored = SignInIntent & { at: number };

const KEY = "shop.signInIntent";
const MAX_AGE_MS = 30 * 60 * 1000;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function rememberSignInIntent(intent: SignInIntent, now = Date.now()): void {
  storage()?.setItem(KEY, JSON.stringify({ ...intent, at: now } satisfies Stored));
}

/** The intent waiting for this sign-in, removed as it is read (it runs once); null when none or stale. */
export function takeSignInIntent(now = Date.now()): SignInIntent | null {
  const store = storage();
  const raw = store?.getItem(KEY);
  if (!raw) return null;
  store?.removeItem(KEY);
  try {
    const value = JSON.parse(raw) as Partial<Stored>;
    if (value.kind !== "wishlistAdd" || typeof value.productId !== "string" || !value.productId) return null;
    if (typeof value.at !== "number" || now - value.at > MAX_AGE_MS || value.at > now) return null;
    return { kind: "wishlistAdd", productId: value.productId };
  } catch {
    return null;
  }
}
