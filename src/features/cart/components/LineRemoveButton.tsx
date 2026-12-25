"use client";

import { Trash2 } from "lucide-react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { lineRemove } from "@/styles/cartChrome";

/** Takes a line out of the bag: a bin icon, named after its product, with "Remove" as its hint. */
export function LineRemoveButton({ name, onRemove }: { name: string; onRemove: () => void }) {
  const t = useShopCopy();
  return (
    <button
      type="button"
      className={lineRemove}
      onClick={onRemove}
      aria-label={t("cart.line.removeNamed", { name })}
      title={t("account.remove")}
    >
      <Trash2 size={17} strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}
