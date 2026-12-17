"use client";

import type { ReactNode } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/** What a free or reduced amount was, struck out before it ("16.00 Free"). */
export function WasAmount({ children }: { children: ReactNode }) {
  const t = useShopCopy();
  return (
    <>
      <span className="sr-only">{t("catalog.markdown.wasPrice")} </span>
      <s className="me-2 font-medium text-[rgb(33_33_33/0.45)]">{children}</s>
    </>
  );
}
