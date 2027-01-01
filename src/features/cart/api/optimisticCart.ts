"use client";

import { toastApiError } from "@/lib/api/toastApiError";
import { insiderAddToCart, insiderRemoveFromCart } from "@/lib/insider";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { cartLineToInsiderItem } from "../utils/insiderCartItem";
import { reportBagAddition, reportBagRemoval } from "../utils/adBagEvent";
import type { ApiCart } from "../types/cart";
import { bagLocked, bagLockedError } from "../utils/bagLock";
import { getStoredCartId, storeCartId } from "../utils/guestToken";
import { marketOfCart } from "../utils/cartMarket";
import { applyServerCart } from "./applyServerCart";
import {
  addCartItem,
  getActiveCart,
  removeCartItem,
  updateCartItem,
} from "./cart.service";

/**
 * Optimistic cart writes.
 *
 * The bag changes (and the drawer opens) the instant the shopper acts; the
 * matching API calls run in the background, strictly one after another. The
 * server cart is written back only once the queue drains, so an early
 * response can never overwrite a quantity the shopper has since bumped again.
 * A failed call rolls its change back, and the bag then re-syncs with the
 * server's real cart.
 */

let inFlight = 0;
let chain: Promise<void> = Promise.resolve();
/** Latest server cart from this batch, held back until the queue drains. */
let latestCart: ApiCart | null = null;
let batchFailed = false;

function currentCartId(): string | null {
  return (
    latestCart?.cartId ?? useCartStore.getState().cartId ?? getStoredCartId()
  );
}

/** Server id for a line — from the store, or a response still held in this batch. */
function serverItemId(variantId: string): string | null {
  const line = useCartStore
    .getState()
    .lines.find((l) => l.variantId === variantId);
  if (line?.cartItemId) return line.cartItemId;
  const item = latestCart?.items.find(
    (i) => i.variantId === variantId || i.sku === variantId,
  );
  return item?.cartItemId ?? null;
}

/**
 * Run a server cart read/write after any in-flight bag edits.
 * The store is replaced only when the queue drains, so an older
 * response cannot clobber a newer quote. A rejection leaves the
 * last successful cart in place.
 */
export function runQueuedCart(run: () => Promise<ApiCart>): Promise<ApiCart> {
  if (inFlight === 0) useCartStore.getState().setSyncing(true);
  inFlight += 1;
  const task = chain.then(async () => {
    try {
      const cart = await run();
      latestCart = cart;
      storeCartId(cart.cartId, marketOfCart(cart));
      return cart;
    } finally {
      finishOne();
    }
  });
  chain = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}

function finishOne() {
  inFlight -= 1;
  if (inFlight > 0) return;

  const cart = latestCart;
  const cartId = currentCartId();
  const failed = batchFailed;
  latestCart = null;
  batchFailed = false;
  useCartStore.getState().setSyncing(false);

  if (!failed) {
    if (cart) applyServerCart(cart);
    else markQuoteFailedIfUnpriced();
    return;
  }
  // Something failed: trust the server's copy of the cart over our guesses.
  void getActiveCart(cartId)
    .then(applyServerCart)
    .catch(() => {
      if (cart) applyServerCart(cart);
      else markQuoteFailedIfUnpriced();
    });
}

/**
 * The tries ended without a server cart: a bag with lines and no totals has nothing more on its
 * way, so it is marked failed (the bag page offers "Try again") rather than left "updating".
 */
export function markQuoteFailedIfUnpriced() {
  const state = useCartStore.getState();
  if (state.lines.length > 0 && state.totals == null) state.setQuoteFailed(true);
}

/** Queues one cart write. Resolves true when the server accepted it, false when it refused. */
/**
 * How an add ended (UAE-G248): ADDED; REFUSED when the cart answered that it cannot take the item (out
 * of stock, not sold in this market: a 4xx answer about the request); FAILED when it could not be asked
 * or could not answer (no connection, a server error, signed out, too many requests): trying again
 * later may work, and the item is not said to be unavailable.
 */
export type CartAddOutcome = "ADDED" | "REFUSED" | "FAILED";

/** REFUSED or FAILED from an error of the cart API (see `CartAddOutcome`). */
export function cartAddOutcomeOf(error: unknown): Exclude<CartAddOutcome, "ADDED"> {
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status !== "number") return "FAILED";
  if (status >= 500 || status === 401 || status === 403 || status === 408 || status === 429) return "FAILED";
  return status >= 400 ? "REFUSED" : "FAILED";
}

function enqueue(
  run: () => Promise<ApiCart | null>,
  rollback: () => void,
  onSynced?: () => void,
): Promise<CartAddOutcome> {
  if (inFlight === 0) useCartStore.getState().setSyncing(true);
  inFlight += 1;
  let outcome: CartAddOutcome = "FAILED";
  chain = chain.then(async () => {
    try {
      const cart = await run();
      if (cart) {
        latestCart = cart;
        // Guests: persist the id now so the next queued call hits the same cart.
        storeCartId(cart.cartId, marketOfCart(cart));
        onSynced?.();
      }
      outcome = "ADDED";
    } catch (error) {
      batchFailed = true;
      outcome = cartAddOutcomeOf(error);
      rollback();
      toastApiError(error);
    } finally {
      finishOne();
    }
  });
  return chain.then(() => outcome);
}

/** What the bag shows for a line before the server answers. `currency` null: not known yet. */
type LineDisplay = Omit<
  CartLine,
  "quantity" | "variantId" | "remote" | "cartItemId" | "currency"
> & { currency: string | null };

/**
 * Add a live catalog item: shows in the bag immediately, syncs behind.
 * A line whose currency is not known is not shown early (its price would read in no or the wrong
 * currency): it appears when the server's cart, which names the currency, comes back.
 * Returns the server's answer: true when the item is in the cart, false when it is not (the early
 * line was taken back). `addItemOptimisticOutcome` says why not.
 */
export function addItemOptimistic(input: {
  sku?: string;
  variantId?: string;
  quantity: number;
  line: LineDisplay;
  /** The "Don't miss this" rail it was added from (QA-70). */
  railSource?: "pinned" | "together" | "addon" | null;
}): Promise<boolean> {
  return addItemOptimisticOutcome(input).then((outcome) => outcome === "ADDED");
}

/** As `addItemOptimistic`, with how the add ended: refused by the cart, or failed (UAE-G248). */
export function addItemOptimisticOutcome(input: {
  sku?: string;
  variantId?: string;
  quantity: number;
  line: LineDisplay;
  /** The "Don't miss this" rail it was added from (QA-70). */
  railSource?: "pinned" | "together" | "addon" | null;
}): Promise<CartAddOutcome> {
  const key = input.variantId ?? input.sku;
  if (!key) return Promise.resolve("REFUSED");
  // Nothing moves on screen while the bag is being paid for.
  if (bagLocked()) {
    toastApiError(bagLockedError());
    return Promise.resolve("FAILED");
  }
  const currency = input.line.currency;
  const line = currency ? { ...input.line, currency } : null;
  // An edit made before this add must still reach the cart before it: a later one does not replace it.
  waitingEdits.delete(key);

  if (line) {
    useCartStore.getState().addLine({
      ...line,
      variantId: key,
      quantity: input.quantity,
      remote: true,
    });
  }

  return enqueue(
    () =>
      addCartItem({
        sku: input.sku,
        variantId: input.variantId,
        quantity: input.quantity,
        cartId: currentCartId(),
        railSource: input.railSource ?? null,
      }),
    () => {
      // Only an early line is taken back; nothing was added early without one.
      if (!line) return;
      const store = useCartStore.getState();
      const shown = store.lines.find((l) => l.variantId === key);
      if (shown) store.updateQuantity(key, shown.quantity - input.quantity);
    },
    () => {
      if (!line) return;
      insiderAddToCart(
        cartLineToInsiderItem(
          {
            ...line,
            variantId: key,
            quantity: input.quantity,
          },
          input.quantity,
        ),
      );
    },
  );
}

/** A quantity edit still waiting its turn; `base` is the line's quantity before the first of its taps. */
type WaitingEdit = { base: number; superseded: boolean };
const waitingEdits = new Map<string, WaitingEdit>();

/**
 * Set a server-backed line's quantity (0 removes it) — instant, synced behind. Quick taps on - and +
 * send only the last number: one call per tap took so long that a shopper who left the page early
 * lost the rest of their taps (2026-12-24).
 */
export function setQuantityOptimistic(variantId: string, quantity: number) {
  if (bagLocked()) {
    toastApiError(bagLockedError());
    return;
  }
  const store = useCartStore.getState();
  const snapshot = store.lines.find((l) => l.variantId === variantId);
  if (!snapshot) return;
  const knownItemId = snapshot.cartItemId ?? null;

  store.updateQuantity(variantId, quantity);

  const waiting = waitingEdits.get(variantId);
  if (waiting) waiting.superseded = true;
  const edit: WaitingEdit = { base: waiting?.base ?? snapshot.quantity, superseded: false };
  waitingEdits.set(variantId, edit);

  enqueue(
    async () => {
      if (edit.superseded) return null;
      if (waitingEdits.get(variantId) === edit) waitingEdits.delete(variantId);
      const cartItemId = knownItemId ?? serverItemId(variantId);
      const cartId = currentCartId();
      // Never reached the server (its add failed) — nothing to sync.
      if (!cartItemId || !cartId) return null;
      return quantity <= 0
        ? removeCartItem({ cartItemId, cartId })
        : updateCartItem({ cartItemId, cartId, quantity });
    },
    () => {
      const current = useCartStore.getState();
      if (current.lines.some((l) => l.variantId === variantId)) {
        current.updateQuantity(variantId, edit.base);
      } else {
        current.addLine({ ...snapshot, quantity: edit.base });
      }
    },
    () => {
      const delta = quantity - edit.base;
      if (delta > 0) {
        insiderAddToCart(cartLineToInsiderItem(snapshot, delta));
        reportBagAddition(latestCart, [{ cartItemId: knownItemId, variantId, sku: variantId, quantity: delta }]);
      }
      else if (delta < 0) {
        insiderRemoveFromCart(cartLineToInsiderItem(snapshot, -delta));
        reportBagRemoval(snapshot, -delta);
      }
    },
  );
}

export function removeItemOptimistic(variantId: string) {
  setQuantityOptimistic(variantId, 0);
}
