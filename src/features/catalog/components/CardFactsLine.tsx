"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  cardFactsBox,
  cardFactsLine,
  cardFactsSize,
  cardFactsWords,
  cardSizePanel,
  cardSizePanelClose,
  cardSizePanelHead,
  cardSizePanelPrice,
  cardSizePanelRow,
} from "@/styles/productCard";
import type { CardBottlesChoice } from "../hooks/useCardBottles";
import type { ProductSummary } from "../types/product";
import { cardFacts } from "../utils/cardFacts";
import { ShopperPrice } from "./ShopperPrice";

const WHO = { MEN: "card.for.men", WOMEN: "card.for.women", UNISEX: "card.for.unisex" } as const;

/**
 * Phones: "EDP · Unisex · 75ML" on the photo, above the Add button (owner, 2026-12-28). A scent sold in
 * several bottles has "75ML ▾": a press opens every size with its price in a small panel at the photo's
 * foot, and the card becomes the one chosen. Laptops keep their sizes on hover (`CardBottles`).
 */
export function CardFactsLine({ product, bottles }: { product: ProductSummary; bottles: CardBottlesChoice }) {
  const t = useShopCopy();
  const [open, setOpen] = useState(false);
  const sizeButton = useRef<HTMLButtonElement>(null);
  const { type, who, size } = cardFacts(product);
  const chosen = bottles.choices.find((choice) => choice.product.id === product.id);
  const words = [type, who && t(WHO[who])].filter((word): word is string => Boolean(word));
  const sizeWord = size ?? chosen?.label;
  if (!words.length && !sizeWord) return null;

  return (
    <div className={cardFactsBox}>
      <p className={cardFactsLine}>
        {/* Each word on its own, so an Arabic word does not split "100ML" beside it. */}
        {words.length ? (
          <span className={cardFactsWords}>
            {words.map((word, i) => (
              <span key={word}>
                {i ? " · " : null}
                <bdi>{word}</bdi>
              </span>
            ))}
          </span>
        ) : null}
        {words.length && sizeWord ? <span className="shrink-0">{" · "}</span> : null}
        {chosen ? (
          <button
            ref={sizeButton}
            type="button"
            className={cardFactsSize}
            aria-expanded={open}
            aria-label={`${t("pdp.otherBottles.title")}: ${sizeWord}`}
            onClick={() => setOpen(true)}
          >
            <bdi>{sizeWord}</bdi>
            <ChevronDown size={12} className="shrink-0 text-copper" aria-hidden="true" />
          </button>
        ) : sizeWord ? (
          <bdi className="shrink-0">{sizeWord}</bdi>
        ) : null}
      </p>
      {open && chosen ? (
        <SizePanel
          bottles={bottles}
          chosenId={product.id}
          onClose={(refocus) => {
            setOpen(false);
            if (refocus) sizeButton.current?.focus({ preventScroll: true });
          }}
        />
      ) : null}
    </div>
  );
}

/** A press outside it, the cross or Escape closes it. */
function SizePanel({
  bottles,
  chosenId,
  onClose,
}: {
  bottles: CardBottlesChoice;
  chosenId: string;
  onClose: (refocus: boolean) => void;
}) {
  const t = useShopCopy();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node)) close.current(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  // "75ML" instead of "EDP 75ML" when the sizes alone tell the bottles apart.
  const sizes = bottles.choices.map(({ product }) => cardFacts(product).size);
  const sizesTell = sizes.every(Boolean) && new Set(sizes).size === sizes.length;

  return (
    <div
      ref={panel}
      className={cardSizePanel}
      role="group"
      aria-label={t("pdp.otherBottles.title")}
      onKeyDown={(event) => event.key === "Escape" && onClose(true)}
    >
      <div className={cardSizePanelHead}>
        {t("product.size")}
        <button type="button" autoFocus className={cardSizePanelClose} aria-label={t("stockAlert.close")} onClick={() => onClose(true)}>
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto">
        {bottles.choices.map(({ product, label }, i) => (
          <button
            key={product.id}
            type="button"
            className={cardSizePanelRow}
            aria-pressed={product.id === chosenId}
            onClick={() => {
              bottles.choose(product.id);
              onClose(true);
            }}
          >
            <bdi>{sizesTell ? sizes[i] : label}</bdi>
            <span className={cardSizePanelPrice}>
              <ShopperPrice product={product} showPercent={false} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
