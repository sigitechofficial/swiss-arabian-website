"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useGiftAwards } from "../hooks/useGiftAwards";
import { useGiftChoiceStore } from "../giftChoiceStore";
import type { PromotionSnapshotV1 } from "../types/promotions";
import {
  CHANGE_GIFT_HASH,
  awaitingGiftChoice,
  canChangeGift,
  giftAwardCode,
  giftNotice,
  unavailableGiftName,
} from "../utils/giftWithPurchase";
import { GiftCartItem } from "./GiftCartItem";
import {
  cartHint,
  promoGifts,
  promoGiftsAwarded,
  promoGiftsChoose,
  promoGiftsDrawer,
  promoGiftsGutter,
  promoGiftsPrompt,
  promoGiftsTitle,
} from "@/styles/cartChrome";

export function GiftWithPurchase({
  snapshot,
  currency,
  selectable = true,
  surface = "page",
  chooser = true,
}: {
  snapshot?: PromotionSnapshotV1 | null;
  /** The bag's currency; null when not known. */
  currency: string | null;
  /** Checkout shows the awarded gift; its "Change gift" goes back to the bag, where the choice is made. */
  selectable?: boolean;
  /** The bag drawer gets compact gift rows. */
  surface?: "page" | "drawer";
  /**
   * Its own "A free gift is waiting" box. The bag drawer and bag page leave it out: the offer rail at
   * the top of the bag is their one prompt for a gift still to choose (owner 2026-12-19).
   */
  chooser?: boolean;
}) {
  const t = useShopCopy();
  const { awards, catalog } = useGiftAwards(snapshot, currency);

  if (!awards.length) return null;
  // The checkout summary pads its own lines.
  const gutter = selectable ? promoGiftsGutter : "";

  return (
    <div className={surface === "drawer" ? promoGiftsDrawer : promoGifts}>
      {awards.map((award, index) => {
        const notice = giftNotice(award, t, unavailableGiftName(award, catalog));
        const key = `${award.promotionCode ?? "gift"}-${index}`;
        if (notice) {
          return (
            <p className={`${cartHint} ${gutter}`} role="status" key={key}>
              {notice}
            </p>
          );
        }
        if (awaitingGiftChoice(award)) {
          if (!chooser) return null;
          return (
            <div className={`${promoGiftsPrompt} ${gutter}`} key={key}>
              <p className={promoGiftsTitle}>{t("promotions.gift.waiting")}</p>
              <button
                type="button"
                className={promoGiftsChoose}
                onClick={() =>
                  useGiftChoiceStore.getState().open(giftAwardCode(award))
                }
              >
                {t("promotions.gift.choose")}
              </button>
            </div>
          );
        }
        return (
          <div className={promoGiftsAwarded} aria-label={t("promotions.gift.awarded")} key={key}>
            {award.giftItems.map((gift, giftIndex) => (
              <GiftCartItem
                key={`${gift.tierId ?? "gift"}-${gift.sku}`}
                line={gift}
                product={catalog.get(gift.sku)}
                currency={currency}
                variant={
                  surface === "drawer"
                    ? "drawer"
                    : selectable
                      ? "cart"
                      : "checkout"
                }
                // One choice per offer, so one button: on its last gift.
                onChange={
                  selectable && canChangeGift(award) && giftIndex === award.giftItems.length - 1
                    ? () => useGiftChoiceStore.getState().open(giftAwardCode(award))
                    : null
                }
                changeHref={
                  !selectable && canChangeGift(award) && giftIndex === award.giftItems.length - 1 ? `/cart${CHANGE_GIFT_HASH}` : null
                }
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
