"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast, toastSuccess } from "@/components/ui/Toaster";
import { useCouponMutations } from "@/features/cart/hooks/useCouponMutations";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { ApiClientError } from "@/lib/api/apiError";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore } from "@/stores/useCartStore";
import { appliedCouponCodes } from "../types/promotions";
import { bagCanChange, couponErrorMessage } from "../utils/couponErrors";
import { forgetLinkedCoupon, readLinkedCoupon } from "../utils/linkedCoupon";
import { couponLoginHref } from "../utils/pendingCoupon";

/**
 * A shared discount link (`/discount/CODE`, UAE-G1652): says that the code waits, and puts it on the bag as soon as
 * something is in it, for guests too. A code the bag refuses for now (a minimum) is tried again when the bag changes;
 * any other refusal is said once and ends it. Draws nothing itself.
 */
export function LinkedCouponRunner() {
  const t = useShopCopy();
  const router = useRouter();
  const pathname = usePathname();
  const currency = useMarketCurrency();
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const syncing = useCartStore((s) => s.syncing);
  const promotions = useCartStore((s) => s.promotions);
  const bag = useCartStore((s) =>
    s.lines
      .map((line) => `${line.variantId}:${line.quantity}`)
      .sort()
      .join("|"),
  );
  const { apply, cartId } = useCouponMutations();
  const [code, setCode] = useState<string | null>(null);
  /** The bag the code was last tried on, and whether its refusal was said. */
  const tried = useRef<{ bag: string | null; said: boolean }>({ bag: null, said: false });

  useEffect(() => {
    const found = readLinkedCoupon();
    if (!found) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the browser's storage is read once the page is there
    setCode(found.code);
    if (found.isNew && !useCartStore.getState().lines.length) toast(t("promotions.coupon.linkWaiting", { code: found.code }));
    // Once per page load: a link always loads the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!code || !bootstrapped || syncing || !cartId || !bag || tried.current.bag === bag) return;
    tried.current.bag = bag;
    const done = () => {
      forgetLinkedCoupon();
      setCode(null);
    };
    if (appliedCouponCodes(promotions).some((used) => used.toUpperCase() === code.toUpperCase())) {
      done();
      return;
    }
    void apply
      .mutateAsync(code)
      .then(() => {
        done();
        toastSuccess(t("promotions.coupon.linkApplied", { code }));
      })
      .catch((refusal: unknown) => {
        if (refusal instanceof ApiClientError && refusal.code === "COUPON_REQUIRES_LOGIN") {
          done();
          const href = couponLoginHref(pathname || "/cart", code);
          toast(t("promotions.coupon.signInToUse", { code }), "info", {
            label: t("promotions.coupon.signInLink"),
            onClick: () => router.push(href),
          });
          return;
        }
        if (!bagCanChange(refusal)) done();
        if (!tried.current.said) toast(couponErrorMessage(refusal, currency, t), "info");
        tried.current.said = true;
      });
    // Runs when the code or the synced bag changes; the other values are read as they are then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, bootstrapped, syncing, cartId, bag]);

  return null;
}
