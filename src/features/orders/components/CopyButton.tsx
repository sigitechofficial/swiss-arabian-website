"use client";

import { useCopyText } from "@/lib/browser/useCopyText";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { ocCopy } from "@/styles/checkoutChrome";

/** "Copy" beside an order number. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const t = useShopCopy();
  const { copied, copy } = useCopyText(value);
  return (
    <button type="button" className={ocCopy} onClick={copy} aria-label={copied ? t("checkout.confirmation.copied") : label}>
      {copied ? t("checkout.confirmation.copied") : t("checkout.confirmation.copy")}
    </button>
  );
}
