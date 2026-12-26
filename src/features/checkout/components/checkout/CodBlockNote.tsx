"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { CheckoutCodBlock } from "../../types/checkout";
import { codBlockText } from "../../utils/codBlock";

/** "Cash on delivery isn’t available for Rose 01.", above the payment methods (both brands). */
export function CodBlockNote({ block, className }: { block?: CheckoutCodBlock | null; className: string }) {
  const text = codBlockText(block, useShopCopy());
  return text ? (
    <p className={className} role="status">
      {text}
    </p>
  ) : null;
}
