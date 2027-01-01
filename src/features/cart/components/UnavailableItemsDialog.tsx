"use client";

import { useEffect, useRef, useState } from "react";
import { DecisionChangeList, DecisionDialog } from "@/components/ui/DecisionDialog";
import { toast } from "@/components/ui/Toaster";
import { removeCartItem } from "@/features/cart/api/cart.service";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { titleWords } from "@/lib/i18n/wordCase";
import { useCartStore, type CartLine } from "@/stores/useCartStore";

/** Why a line is left out, in the shopper's words. An older server only sends the state. */
export const HELD_REASON: Record<string, MessageKey> = {
  OUT_OF_STOCK: "cart.unavailable.OUT_OF_STOCK",
  NO_LONGER_SOLD: "cart.unavailable.NO_LONGER_SOLD",
  NOT_IN_MARKET: "cart.issue.PRODUCT_NOT_VISIBLE",
};
/** These never come back by themselves: they leave the bag instead of waiting in it. */
export const STAYS_AWAY = new Set(["NO_LONGER_SOLD", "NOT_IN_MARKET"]);

export const heldReasonOf = (line: CartLine) => line.heldReason ?? line.heldStatus ?? "UNAVAILABLE";

const heldKey = (line: CartLine) => line.cartItemId ?? line.variantId;

/** Items the shopper has already been told about in this visit, so each is said once. */
const SEEN_KEY = "sa-bag-held-seen";
function readSeen(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}
function addSeen(keys: string[]) {
  try {
    sessionStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...readSeen(), ...keys])]));
  } catch {
    // Private mode: the dialog may show again next time, which is safe.
  }
}

/** One dialog at a time: the drawer and the bag page under it may both be mounted. */
let owner: symbol | null = null;

/**
 * Items left out of the order, said once in a modal (owner, 2027-01-01) instead of a section in the
 * bag: each with its reason. Items that can never come back (no longer sold, not sold in this market)
 * are taken out of the bag at once; out-of-stock ones wait there and come back by themselves when
 * they can be sold again, unless the shopper removes them here. On the shared decision dialog, as
 * checkout's "Your order has changed".
 *
 * `active`: only where the shopper is looking at the bag (the open drawer, the bag page, checkout).
 */
export function UnavailableItemsDialog({ active }: { active: boolean }) {
  const copy = useShopCopy();
  const cartId = useCartStore((s) => s.cartId);
  const held = useCartStore((s) => s.unavailableLines);
  const setCartFromApi = useCartStore((s) => s.setCartFromApi);
  const me = useRef(Symbol("held-dialog"));
  const [shown, setShown] = useState<CartLine[]>([]);
  const [busy, setBusy] = useState(false);
  const removing = useRef(new Set<string>());

  useEffect(() => {
    const self = me.current;
    return () => {
      if (owner === self) owner = null;
    };
  }, []);

  // New held items, while the bag is in view: take the ones that never return out, then tell once.
  useEffect(() => {
    if (!active || !cartId || shown.length > 0) return;
    if (owner && owner !== me.current) return;
    const seen = readSeen();
    const fresh = held.filter((line) => !seen.has(heldKey(line)));
    if (fresh.length === 0) return;
    owner = me.current;
    addSeen(fresh.map(heldKey));
    const gone = fresh.filter((line) => STAYS_AWAY.has(heldReasonOf(line)) && line.cartItemId);
    // What was left out, as it was: the lines taken out below leave the bag, not the dialog.
    void (async () => {
      setShown(fresh);
      for (const line of gone) {
        if (removing.current.has(line.cartItemId!)) continue;
        removing.current.add(line.cartItemId!);
        try {
          setCartFromApi(await removeCartItem({ cartId, cartItemId: line.cartItemId! }));
        } catch {
          // Left in the bag as it was; the dialog still says why it is not in the order.
        }
      }
    })();
  }, [active, cartId, held, shown.length, setCartFromApi]);

  function close() {
    setShown([]);
    if (owner === me.current) owner = null;
  }

  const waiting = shown.filter((line) => !STAYS_AWAY.has(heldReasonOf(line)));

  async function removeWaiting() {
    if (!cartId) return;
    setBusy(true);
    let failed = false;
    for (const line of waiting) {
      if (!line.cartItemId) continue;
      try {
        setCartFromApi(await removeCartItem({ cartId, cartItemId: line.cartItemId }));
      } catch {
        failed = true;
      }
    }
    setBusy(false);
    if (failed) toast(copy("cart.unavailable.removeFailed"), "error");
    close();
  }

  if (shown.length === 0) return null;
  return (
    // Escape, Back and the backdrop are "Got it": nothing is lost, waiting items come back by themselves.
    <DecisionDialog
      open
      title={copy("cart.unavailable.title")}
      intro={copy(waiting.length > 0 ? "cart.unavailable.body" : "cart.unavailable.bodyRemoved")}
      primary={{ label: copy("cart.unavailable.ok"), onClick: close }}
      secondary={
        waiting.length > 0
          ? { label: copy("cart.unavailable.removeAll"), onClick: () => void removeWaiting(), disabled: busy }
          : undefined
      }
      onDismiss={close}
    >
      <div data-cart-unavailable>
        <DecisionChangeList
          rows={shown.map((line) => ({
            key: heldKey(line),
            text: titleWords(line.title),
            to: copy(HELD_REASON[heldReasonOf(line)] ?? "cart.unavailable.UNAVAILABLE"),
          }))}
        />
      </div>
    </DecisionDialog>
  );
}
