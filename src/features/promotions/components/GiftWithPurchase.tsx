"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopHasOwnText } from "@/lib/i18n/ShopLocaleProvider";
import { GiftGoal } from "./GiftGoal";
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
  promoGiftsDrawer,
  promoGiftsGutter,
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
   * Ask for a gift still to choose here, in the offer rail's gift row. Surfaces with the offer rail
   * (bag drawer, bag page, checkout) leave it out: the rail is their one prompt (owner 2026-12-19); a
   * surface without it (the assistant's bag) asks here, in the same row (2026-12-20).
   */
  chooser?: boolean;
}) {
  const t = useShopCopy();
  const hasOwn = useShopHasOwnText();
  const { awards, catalog } = useGiftAwards(snapshot, currency);

  // A gift still to choose is not drawn without the chooser. With nothing else to draw there is no
  // box either: an empty one under the bag's last line kept that line's divider (2026-12-26).
  const drawn = awards
    .map((award) => ({ award, notice: giftNotice(award, t, unavailableGiftName(award, catalog)) }))
    .filter(({ award, notice }) => notice || chooser || !awaitingGiftChoice(award));
  if (!drawn.length) return null;
  // The checkout summary pads its own lines.
  const gutter = selectable ? promoGiftsGutter : "";

  return (
    <div className={surface === "drawer" ? promoGiftsDrawer : promoGifts}>
      {drawn.map(({ award, notice }, index) => {
        const key = `${award.promotionCode ?? "gift"}-${index}`;
        if (notice) {
          return (
            <p className={`${cartHint} ${gutter}`} role="status" key={key}>
              {notice}
            </p>
          );
        }
        if (awaitingGiftChoice(award)) {
          return (
            <div className={gutter} key={key} data-gift-goal="">
              <GiftGoal
                names={[]}
                choose={() => useGiftChoiceStore.getState().open(giftAwardCode(award))}
                t={t}
                hasOwn={hasOwn}
              />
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
