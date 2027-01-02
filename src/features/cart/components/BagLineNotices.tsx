"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { toast } from "@/components/ui/Toaster";
import { SizedImage } from "@/components/ui/SizedImage";
import { removeCartItem } from "@/features/cart/api/cart.service";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { titleWords } from "@/lib/i18n/wordCase";
import { closeLoweredNote, loweredNoteKey, useClosedLoweredNotes } from "../utils/loweredNotes";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { HELD_REASON, STAYS_AWAY, UnavailableItemsDialog, heldReasonOf } from "./UnavailableItemsDialog";
import { tileGround, photoCorner } from "@/styles/productCard";

/** What a brand dresses the notices in; the content and the behaviour are the same for every brand. */
export type BagLineNoticesLook = {
  box: string;
  title: string;
  text: string;
  picture: string;
  name: string;
  reason: string;
  action: string;
};

/**
 * Quiet, under the bag's items (owner, 2027-01-01): a hairline above it instead of a box, the title in
 * the section style (14px medium), no text heavier than medium.
 */
const DEFAULT_LOOK: BagLineNoticesLook = {
  box: "border-t border-[var(--line)] pt-3",
  title: "m-0 text-body-sm font-medium",
  text: "m-0 text-label text-ink/70",
  picture: `${tileGround} ${photoCorner} bg-white`,
  name: "m-0 text-body-sm font-medium",
  reason: "m-0 text-label text-ink/70",
  action:
    "cursor-pointer border-0 bg-transparent p-2 text-sm text-ink underline hover:text-copper disabled:cursor-wait disabled:opacity-50",
};


/**
 * What the shopper must know about single lines of the bag, by name (821, 828): items left out of the
 * order, each with its true reason and Remove, and items whose quantity was lowered because fewer are
 * left. Read from the bag as it is now, so a notice goes as soon as its cause does; shown in the
 * drawer, on the bag page and at checkout, in every brand.
 *
 * Held items aren't in the totals or the order, and checkout goes ahead without them. They come back by
 * themselves when they can be sold again (checkout QA: an out-of-stock item used to vanish from the bag).
 */
export function BagLineNotices({
  look = DEFAULT_LOOK,
  className = "",
  heldInDialog,
}: {
  look?: BagLineNoticesLook;
  /** Room around the notices; nothing is drawn, and no room taken, when there are none. */
  className?: string;
  /**
   * Items left out of the order are said once in a modal (UnavailableItemsDialog) instead of a section
   * here; true where the bag is in view (the open drawer, the bag page, checkout). Swiss Arabian
   * (owner, 2027-01-01); a brand without it keeps the section.
   */
  heldInDialog?: { active: boolean };
}) {
  const copy = useShopCopy();
  const cartId = useCartStore((s) => s.cartId);
  const held = useCartStore((s) => s.unavailableLines);
  const lines = useCartStore((s) => s.lines);
  const closed = useClosedLoweredNotes();
  const setCartFromApi = useCartStore((s) => s.setCartFromApi);
  const [removing, setRemoving] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useBackInStockToasts(held, lines);

  const lowered = lines.filter((line) => {
    const key = loweredNoteKey(line);
    return key !== null && !closed.includes(key);
  });

  /** The button is gone with its row: the focus goes to the next one, or stays at this place on the page. */
  function keepFocus(index: number) {
    requestAnimationFrame(() => {
      const buttons = root.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
      const next = buttons?.[Math.min(index, buttons.length - 1)];
      (next ?? root.current)?.focus({ preventScroll: true });
    });
  }

  async function remove(line: CartLine, index: number) {
    if (!cartId || !line.cartItemId) return;
    setRemoving(line.cartItemId);
    try {
      setCartFromApi(await removeCartItem({ cartId, cartItemId: line.cartItemId }));
      // The toast is read out by screen readers.
      toast(copy("cart.unavailable.removed", { name: line.title }), "success");
      setRemoving(null);
      keepFocus(index);
    } catch {
      toast(copy("cart.unavailable.removeFailed"), "error");
      setRemoving(null);
    }
  }

  // Only when it is true of every item listed.
  const allReturn = held.every((line) => !STAYS_AWAY.has(heldReasonOf(line)));
  const showSection = !heldInDialog && held.length > 0;
  const empty = !showSection && lowered.length === 0;

  // Empty, it stays as a place for the focus, out of the line: a page's gap would count on both its sides.
  return (
    <div ref={root} tabIndex={-1} className={empty ? "absolute outline-none" : `outline-none space-y-3 ${className}`} data-bag-notices>
      {lowered.map((line, index) => (
        <div key={loweredNoteKey(line)} role="status" className={`flex items-start gap-3 ${look.box}`} data-bag-lowered>
          <p className={`min-w-0 flex-1 ${look.text}`}>
            {copy("cart.lowered", {
              name: titleWords(line.title),
              asked: String(line.askedQuantity),
              count: String(line.quantity),
            })}
          </p>
          <button
            type="button"
            className="-m-2 grid size-9 shrink-0 cursor-pointer place-items-center border-0 bg-transparent p-0 text-current"
            aria-label={copy("promo.close")}
            onClick={() => {
              closeLoweredNote(line);
              keepFocus(index);
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
      {heldInDialog ? <UnavailableItemsDialog active={heldInDialog.active} /> : null}
      {showSection ? (
        <section aria-label={copy("cart.unavailable.title")} className={look.box} data-cart-unavailable>
          <h2 className={look.title}>{copy("cart.unavailable.title")}</h2>
          <p className={`mt-1 mb-3 ${look.text}`}>
            {copy(allReturn ? "cart.unavailable.body" : "cart.unavailable.bodyStaysAway")}
          </p>
          <ul className="m-0 list-none space-y-3 p-0">
            {held.map((line, index) => (
              <li key={line.cartItemId ?? line.variantId} className="flex items-center gap-3">
                {line.imageUrl ? (
                  <span className={`${look.picture} grid size-14 shrink-0 place-items-center overflow-hidden opacity-60`}>
                    <SizedImage width={56} src={line.imageUrl} alt="" className="size-full object-contain" />
                  </span>
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className={`line-clamp-2 ${look.name}`}>{titleWords(line.title)}</p>
                  <p className={look.reason}>{copy(HELD_REASON[heldReasonOf(line)] ?? "cart.unavailable.UNAVAILABLE")}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void remove(line, lowered.length + index)}
                  disabled={removing === line.cartItemId}
                  aria-label={copy("cart.unavailable.removeNamed", { name: line.title })}
                  className={look.action}
                >
                  {copy("cart.unavailable.remove")}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/** Lines already announced: the drawer and the page under it both show the notices, and say it once. */
const announced = new Map<string, number>();

/** "Secret Oud is back in stock": a held line that came back to the bag. */
function useBackInStockToasts(held: CartLine[], lines: CartLine[]) {
  const copy = useShopCopy();
  const heldBefore = useRef(new Map<string, string>());
  useEffect(() => {
    const active = new Set(lines.map((line) => line.cartItemId).filter(Boolean));
    for (const [id, title] of heldBefore.current) {
      if (!active.has(id) || Date.now() - (announced.get(id) ?? 0) < 5000) continue;
      announced.set(id, Date.now());
      toast(copy("cart.unavailable.backInStock", { name: title }), "success");
    }
    heldBefore.current = new Map(
      held.filter((line) => line.cartItemId).map((line) => [line.cartItemId!, line.title]),
    );
  }, [held, lines, copy]);
}
