"use client";

import type { MouseEvent } from "react";
import { Heart } from "lucide-react";
import { useWishlistToggle } from "../hooks/useWishlistToggle";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

type WishlistHeartButtonProps = {
  productId: string;
  /** Names the button after its product, so a grid of hearts is not 24 identical buttons (UAE-G903). */
  productName?: string;
  size?: "card" | "pdp";
  /** Replaces the default look (for example the product page buy bar styling). Behavior is unchanged. */
  className?: string;
};

export function WishlistHeartButton({
  productId,
  productName,
  size = "card",
  className,
}: WishlistHeartButtonProps) {
  const { available, inWishlist, isAuthenticated, disabled, toggle } =
    useWishlistToggle(productId);
  const t = useShopCopy();

  if (!available) return null;

  const compact = size === "card";

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    toggle();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-pressed={inWishlist}
      aria-label={heartLabel(t, { isAuthenticated, inWishlist, name: productName?.trim() })}
      className={
        className
          ? `${className} disabled:cursor-wait`
          : `flex cursor-pointer items-center justify-center rounded-full border bg-page/90 text-sa-primary transition-colors hover:border-terra hover:text-terra disabled:cursor-wait ${
              compact
                ? // 32px to see, 44px to tap: the invisible ring widens the target (UAE-G837).
                  "relative size-8 border-sa-border after:absolute after:-inset-1.5 after:rounded-full after:content-['']"
                : "size-11 border-sa-input"
            } ${inWishlist ? "border-terra text-terra" : ""}`
      }
    >
      <Heart
        className={className ? undefined : compact ? "size-4" : "size-5"}
        strokeWidth={1.75}
        fill={inWishlist ? "currentColor" : "none"}
      />
    </button>
  );
}

type Copy = ReturnType<typeof useShopCopy>;

/** The heart's name: what it does, to which product when the product is known. */
export function heartLabel(t: Copy, state: { isAuthenticated: boolean; inWishlist: boolean; name?: string }): string {
  const { isAuthenticated, inWishlist, name } = state;
  if (!isAuthenticated) return name ? t("wishlist.signInToSaveNamed", { name }) : t("wishlist.signInToSave");
  if (inWishlist) return name ? t("wishlist.removeNamed", { name }) : t("wishlist.remove");
  return name ? t("wishlist.addNamed", { name }) : t("wishlist.add");
}
