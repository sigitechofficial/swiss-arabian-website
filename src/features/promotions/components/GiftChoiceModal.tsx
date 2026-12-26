"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useFailureToast } from "@/components/ui/Toaster";
import { useEffect, useId, useRef, useState } from "react";
import {
  PopperBurstLayer,
  partyPopperBurst,
  type PopperBurst,
} from "@/features/cart/components/BundleCelebration";
import { ContentModal } from "@/components/ui/ContentModal";
import { useGiftChoiceDialog } from "../hooks/useGiftChoiceDialog";
import type { PromotionGiftAward } from "../types/promotions";
import { giftErrorMessage } from "../utils/giftWithPurchase";
import { giftGridColumns, giftWindowSize } from "../utils/giftWindow";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  cartHint,
  giftChoiceLater,
  giftChoiceList,
  giftChoiceMedia,
  giftChoiceAdded,
  giftChoiceAddedList,
  giftChoiceChosen,
  giftChoiceConfetti,
  giftChoiceReveal,
  giftChoiceSelect,
} from "@/styles/cartChrome";
import {
  cardImg,
  cardMedia,
  cardName,
  cardPrice,
  cardTextNoScent,
} from "@/styles/productCard";
import { formatMoney } from "@/lib/format/money";
import { Check, Gift } from "lucide-react";
import { SizedImage } from "@/components/ui/SizedImage";

export type GiftChoiceModalProps = {
  award: PromotionGiftAward;
  celebrate: boolean;
  onClose: () => void;
};

/** Swiss Arabian's free-gift choice dialog (logic in `useGiftChoiceDialog`). */
export function GiftChoiceModal({
  award,
  celebrate,
  onClose,
}: GiftChoiceModalProps) {
  const t = useShopCopy();
  const titleId = useId();
  // The gift chosen gets its moment: party poppers around it, then the dialog closes (owner,
  // 2026-12-21: "on gift selection there is no excitement at all").
  const dialog = useGiftChoiceDialog(award, onClose, { celebrate: true });
  const listRef = useRef<HTMLUListElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [burst, setBurst] = useState<PopperBurst | null>(null);
  useEffect(() => {
    if (!dialog.added) return;
    const card =
      listRef.current?.querySelector(
        `[data-gift-sku="${CSS.escape(dialog.added)}"]`,
      ) ?? null;
    // Centred, so the card's pop and glow are not cut by the scroll area's edge.
    card?.scrollIntoView({ block: "center", behavior: "smooth" });
    // The poppers frame the card where the scroll leaves it.
    const fire = setTimeout(
      () => setBurst(partyPopperBurst(null, layerRef.current, card)),
      320,
    );
    return () => clearTimeout(fire);
  }, [dialog.added]);
  const error = dialog.error
    ? giftErrorMessage(dialog.error.code, dialog.error.message, t)
    : null;
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(error, { inline: true });
  return (
    // The site's one content modal (owner 2026-12-12): each brand's look, one behaviour.
    <ContentModal
      onClose={onClose}
      // The sheet's own header (owner, 2026-12-21): the label, the title and the close button in one
      // band that stays while the gifts scroll; on phones under the grab handle.
      eyebrow={t("checkout.confirmation.freeGift")}
      title={
        <span aria-live="polite">
          {t(dialog.added ? "promotions.gift.added" : "promotions.gift.yours")}
        </span>
      }
      subtitle={t("promotions.gift.chooseOne")}
      size={giftWindowSize(dialog.gifts.length)}
      closeLabel={t("promotions.gift.close")}
      panelClassName={celebrate ? giftChoiceReveal : ""}
      footer={
        <button type="button" className={giftChoiceLater} onClick={onClose}>
          {t("promotions.gift.notNow")}
        </button>
      }
    >
      <div ref={layerRef} className={giftChoiceConfetti} aria-hidden="true">
        <PopperBurstLayer burst={burst} />
      </div>
      <ul
        ref={listRef}
        className={`${giftChoiceList} ${giftGridColumns(dialog.gifts.length)} ${dialog.added ? giftChoiceAddedList : ""}`}
        aria-label={t("promotions.gift.choices")}
      >
        {dialog.gifts.map((gift, index) => (
          <li
            key={gift.sku}
            data-gift-sku={gift.sku}
            className="group/gift"
            data-chosen={gift.chosen ? "" : undefined}
            data-added={dialog.added === gift.sku ? "" : undefined}
            style={{ animationDelay: `${80 + index * 70}ms` }}
          >
            {/* The photo picks the gift too (a mouse convenience); its button is the control
                keyboards and screen readers use. */}
            <div
              onClick={(event) => {
                // The button inside handles its own click.
                if ((event.target as HTMLElement).closest("button")) return;
                if (dialog.pending) return;
                if (gift.chosen) onClose();
                else void dialog.select(gift.sku);
              }}
              className={`${cardMedia} ${giftChoiceMedia} mb-2.5! ${gift.chosen || dialog.added === gift.sku ? giftChoiceChosen : ""} ${dialog.added === gift.sku ? giftChoiceAdded : ""}`}
            >
              {gift.image ? (
                <SizedImage
                  width={240}
                  src={gift.image}
                  alt=""
                  className={`${cardImg} object-top! pt-4!`}
                />
              ) : (
                <Gift aria-hidden="true" strokeWidth={1.25} className="absolute inset-0 m-auto size-12 text-copper opacity-50" />
              )}
              <button
                type="button"
                className={`${giftChoiceSelect} ${dialog.added === gift.sku ? "disabled:opacity-100" : ""}`}
                disabled={dialog.pending}
                aria-pressed={gift.chosen}
                aria-describedby={`${titleId}-${index}`}
                onClick={() =>
                  gift.chosen ? onClose() : void dialog.select(gift.sku)
                }
              >
                {gift.chosen || dialog.added === gift.sku ? (
                  <Check aria-hidden="true" />
                ) : null}
                {t(
                  gift.chosen || dialog.added === gift.sku
                    ? "subs.plan.selected"
                    : "subs.plan.select",
                )}
              </button>
            </div>
            {/* `-mt-1` takes back the name's own top margin: the photo above has its space already. */}
            <div className={`-mt-1 ${cardTextNoScent}`}>
              <p
                id={`${titleId}-${index}`}
                className={cardName}
              >
                {titleWords(gift.title)}
              </p>
              <p
                className={`m-0 flex flex-wrap items-baseline gap-x-2 ${cardPrice}`}
              >
                {gift.worth != null && gift.currency ? (
                  <s
                    className="text-caption font-medium text-[rgb(33_33_33/0.5)]"
                    dir="ltr"
                  >
                    {formatMoney(gift.worth, gift.currency)}
                  </s>
                ) : null}
                <span>{t("orders.free")}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
      {error ? (
        <p className={cartHint} role="alert">
          {error}
        </p>
      ) : null}
    </ContentModal>
  );
}
