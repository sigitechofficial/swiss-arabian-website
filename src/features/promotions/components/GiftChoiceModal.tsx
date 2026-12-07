"use client";

import { useFailureToast } from "@/components/ui/Toaster";
import { useId } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useGiftChoiceDialog } from "../hooks/useGiftChoiceDialog";
import type { PromotionGiftAward } from "../types/promotions";
import { giftErrorMessage } from "../utils/giftWithPurchase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  cartHint,
  giftChoiceBackdrop,
  giftChoiceDialog,
  giftChoiceKicker,
  giftChoiceLater,
  giftChoiceLede,
  giftChoiceList,
  giftChoiceName,
  giftChoicePh,
  giftChoiceReveal,
  giftChoiceRoot,
} from "@/styles/cartChrome";

export type GiftChoiceModalProps = {
  award: PromotionGiftAward;
  celebrate: boolean;
  onClose: () => void;
};

/** Swiss Arabian's free-gift choice dialog (logic in `useGiftChoiceDialog`). */
export function GiftChoiceModal({ award, celebrate, onClose }: GiftChoiceModalProps) {
  const t = useShopCopy();
  const titleId = useId();
  const dialog = useGiftChoiceDialog(award, onClose);
  const error = dialog.error ? giftErrorMessage(dialog.error.code, dialog.error.message, t) : null;
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(error, { inline: true });
  return (
    // One modal dialog (UAE-G373): focus kept inside, page behind inert, Escape closes.
    <ModalDialog open onClose={onClose} labelledBy={titleId}>
    <div className={giftChoiceRoot}>
      <button
        type="button"
        tabIndex={-1}
        className={giftChoiceBackdrop}
        aria-label={t("promotions.gift.close")}
        onClick={onClose}
      />
      <div
        className={`${giftChoiceDialog} ${celebrate ? giftChoiceReveal : ""}`}
      >
        <p className={giftChoiceKicker}>{t("checkout.confirmation.freeGift")}</p>
        <h2 id={titleId}>{t("promotions.gift.yours")}</h2>
        <p className={giftChoiceLede}>
          {t("promotions.gift.chooseOne")}
        </p>
        <ul className={giftChoiceList} aria-label={t("promotions.gift.choices")}>
          {dialog.gifts.map((gift, index) => {
            const { title, image } = gift;
            return (
              <li
                key={gift.sku}
                style={{ animationDelay: `${80 + index * 70}ms` }}
              >
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt={title} width={128} height={128} />
                ) : (
                  <span className={giftChoicePh} aria-hidden="true" />
                )}
                <span className={giftChoiceName}>
                  {title}
                  {gift.showSku ? (
                    <small>{gift.sku}</small>
                  ) : null}
                </span>
                <button
                  type="button"
                  disabled={dialog.pending}
                  onClick={() => void dialog.select(gift.sku)}
                >
                  {t("subs.plan.select")}
                </button>
              </li>
            );
          })}
        </ul>
        {error ? (
          <p className={cartHint} role="alert">
            {error}
          </p>
        ) : null}
        <button type="button" className={giftChoiceLater} onClick={onClose}>
          {t("promotions.gift.notNow")}
        </button>
      </div>
    </div>
    </ModalDialog>
  );
}
