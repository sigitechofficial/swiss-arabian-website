"use client";

import { useFailureToast } from "@/components/ui/Toaster";
import { useId } from "react";
import { ContentModal } from "@/components/ui/ContentModal";
import { useGiftChoiceDialog } from "../hooks/useGiftChoiceDialog";
import type { PromotionGiftAward } from "../types/promotions";
import { giftErrorMessage } from "../utils/giftWithPurchase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  cartHint,
  giftChoiceBody,
  giftChoiceKicker,
  giftChoiceLater,
  giftChoiceLede,
  giftChoiceList,
  giftChoiceChosen,
  giftChoiceReveal,
  giftChoiceSelect,
} from "@/styles/cartChrome";
import { cardImg, cardMedia, cardNameDense, cardPrice } from "@/styles/productCard";
import { formatMoney } from "@/lib/format/money";
import { Check } from "lucide-react";
import { SizedImage } from "@/components/ui/SizedImage";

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
    // The site's one content modal (owner 2026-12-12): each brand's look, one behaviour.
    <ContentModal
      onClose={onClose}
      label={t("promotions.gift.yours")}
      size="lg"
      closeLabel={t("promotions.gift.close")}
      bare
      panelClassName={celebrate ? giftChoiceReveal : ""}
    >
      <div aria-labelledby={titleId} className={giftChoiceBody}>
        <p className={giftChoiceKicker}>{t("checkout.confirmation.freeGift")}</p>
        <h2 id={titleId}>{t("promotions.gift.yours")}</h2>
        <p className={giftChoiceLede}>
          {t("promotions.gift.chooseOne")}
        </p>
        <ul className={giftChoiceList} aria-label={t("promotions.gift.choices")}>
          {dialog.gifts.map((gift, index) => (
            <li key={gift.sku} data-chosen={gift.chosen ? "" : undefined} style={{ animationDelay: `${80 + index * 70}ms` }}>
              <div className={`${cardMedia} mb-2.5! ${gift.chosen ? giftChoiceChosen : ""}`}>
                {gift.image ? (
                  <SizedImage width={240} src={gift.image} alt="" className={`${cardImg} object-top! pt-4!`} />
                ) : null}
                <button
                  type="button"
                  className={giftChoiceSelect}
                  disabled={dialog.pending}
                  aria-pressed={gift.chosen}
                  aria-describedby={`${titleId}-${index}`}
                  onClick={() => (gift.chosen ? onClose() : void dialog.select(gift.sku))}
                >
                  {gift.chosen ? <Check aria-hidden="true" /> : null}
                  {t(gift.chosen ? "subs.plan.selected" : "subs.plan.select")}
                </button>
              </div>
              <p id={`${titleId}-${index}`} className={`m-0! ${cardNameDense}`}>{gift.title}</p>
              <p className={`m-0 mt-1 flex flex-wrap items-baseline gap-x-2 ${cardPrice}`}>
                {gift.worth != null && gift.currency ? (
                  <s className="text-caption font-medium text-[rgb(33_33_33/0.5)]" dir="ltr">
                    {formatMoney(gift.worth, gift.currency)}
                  </s>
                ) : null}
                <span>{t("orders.free")}</span>
              </p>
            </li>
          ))}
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
    </ContentModal>
  );
}
