"use client";

import { useId, type ReactNode } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { SideSheet } from "@/components/ui/SideSheet";
import { SHEET_QUERY, useMediaQuery } from "@/components/ui/select/useMediaQuery";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { SizedImage } from "@/components/ui/SizedImage";
import { tileGround, photoCorner } from "@/styles/productCard";

/**
 * A subscription task in a sheet: from the bottom on phones, from the side on larger screens,
 * with its title and a close button. The body scrolls; a sticky footer inside it stays in view.
 */
export function SubscriptionSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const t = useShopCopy();
  const phone = useMediaQuery(SHEET_QUERY);
  const headingId = useId();
  if (phone) {
    return (
      <BottomSheet open={open} onClose={onClose} title={title}>
        {children}
      </BottomSheet>
    );
  }
  return (
    <SideSheet open={open} onClose={onClose} labelledBy={headingId}>
      <div className="flex h-full w-[min(100vw,520px)] flex-col bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-[#E6DCCB] px-5 py-4">
          <h2 id={headingId} className="m-0 text-title-sm font-semibold text-[#2B1D17]">
            {title}
          </h2>
          <button
            type="button"
            className="cursor-pointer rounded-full border border-[#E6DCCB] bg-white px-3 py-1 text-label text-[#2B1D17]"
            onClick={onClose}
          >
            {t("ui.sheet.close")}
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </SideSheet>
  );
}

/** A fragrance's photo in a small square (blank when it has none). */
export function FragranceThumb({ imageUrl, size = "md" }: { imageUrl?: string | null; size?: "sm" | "md" }) {
  return (
    <span className={`${tileGround} grid shrink-0 place-items-center overflow-hidden ${photoCorner} bg-[#F3EBDA] ${size === "sm" ? "size-11" : "size-14"}`}>
      {imageUrl ? (
        <SizedImage width={56} src={imageUrl} alt="" className="size-full object-contain p-1" />
      ) : null}
    </span>
  );
}
