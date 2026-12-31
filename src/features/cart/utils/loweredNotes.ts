import { useSyncExternalStore } from "react";
import type { CartLine } from "@/stores/useCartStore";

/**
 * The notes "we changed 5 to 3" the shopper has closed. Kept beside the bag's own storage, not in it: every
 * tab writes its whole bag there, and a tab opened earlier would bring a closed note back (828).
 */
const STORAGE_KEY = "bag-lowered-notes-closed";
/** The last few are enough: a line that is gone never asks again. */
const KEPT = 20;

const listeners = new Set<() => void>();
/** Only what the browser refused to store: closed until the page is left. */
let memory = "";

function read(): string {
  try {
    return [window.localStorage.getItem(STORAGE_KEY), memory].filter(Boolean).join("|");
  } catch {
    return memory;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) onChange();
  };
  listeners.add(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** One lowering of one line ("5 to 3"): a closed note speaks again only when the line is lowered again. */
export function loweredNoteKey(line: Pick<CartLine, "cartItemId" | "askedQuantity" | "quantity">): string | null {
  if (!line.cartItemId || line.askedQuantity == null || line.askedQuantity <= line.quantity) return null;
  return `${line.cartItemId}:${line.askedQuantity}:${line.quantity}`;
}

export function closeLoweredNote(line: CartLine) {
  const key = loweredNoteKey(line);
  if (!key) return;
  const closed = read().split("|").filter((entry) => entry && entry !== key);
  const next = [...closed, key].slice(-KEPT).join("|");
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    memory = next;
  }
  listeners.forEach((listener) => listener());
}

/** The closed notes, the same in every open tab. */
export function useClosedLoweredNotes(): string[] {
  return useSyncExternalStore(subscribe, read, () => "").split("|");
}
