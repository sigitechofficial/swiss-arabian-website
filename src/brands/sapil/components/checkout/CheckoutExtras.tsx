"use client";

import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { useId, useState, type FormEvent } from "react";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import type { CheckoutSessionResponse } from "@/features/checkout/types/checkout";
import { formatPoints, type LoyaltyEarnPreviewView } from "@/features/loyalty/types/loyalty";
import { useGiftCardMutations } from "@/features/promotions/hooks/useGiftCardMutations";
import type { visibleGiftCards } from "@/features/promotions";
import { ApiClientError } from "@/lib/api/apiError";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { useStoreCreditOption, type StoreCreditOptionProps } from "@/features/storeCredit/hooks/useStoreCreditOption";
import { Button, Checkbox } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useSapilCopy, type SapilTranslator } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { useSapilMoney } from "../commerce/shared";
import { RAIL_HEAD_DESKTOP_ONLY, RailControls, useRail } from "../home/useRail";
import { railSourceOf } from "@/features/merchandising/hooks/useBagAddOns";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { useRecommendationTracking } from "@/lib/analytics/useRecommendationTracking";
import { SizedImage } from "@/components/ui/SizedImage";

/* ——— "Don't miss this": add-ons above the form (Swiss `MissThisSwiper`) ——— */

/**
 * One row of add-ons that scrolls sideways when they do not fit. Like every Sapil rail it shows no
 * scrollbar: touch screens swipe, and the previous / next arrows (shown only while some add-ons are
 * out of view, and not on phones) reach the rest with a mouse or keyboard.
 */
type MissThisProps = {
  products: CatalogProduct[];
  /** One of the market's own rows (its title from the admin); without it, "Don't miss this". */
  title?: string;
  canAdd: (product: CatalogProduct) => boolean;
  onAdd: (product: CatalogProduct) => void;
};

/**
 * An add-on's price for this shopper (list, markdown and automatic discount by the one rule, D56),
 * with what it was struck. Nothing when it has no price.
 */
function MissThisPrice({
  product,
  money,
  was,
}: {
  product: CatalogProduct;
  money: (amount: number | null | undefined, currency: string | null | undefined) => string;
  was: string;
}) {
  const price = useProductDisplayPrice(product);
  if (!price) return null;
  if (price.pending) {
    return (
      <span className="block text-[13px] text-sapil-ink-2 tabular-nums">
        <PendingPrice text={money(price.now, price.currency)} />
      </span>
    );
  }
  return (
    <span className="block text-[13px] text-sapil-ink-2 tabular-nums" data-display-price={price.source}>
      {money(price.now, price.currency)}
      {price.was != null ? (
        <s className="text-sapil-muted ms-[6px]">
          <span className="sr-only">{was} </span>
          {money(price.was, price.currency)}
        </s>
      ) : null}
    </span>
  );
}

export function MissThisRow(props: MissThisProps) {
  // The add-ons arrive after the page: the rail mounts with them, so it measures the real row.
  return props.products.length ? <MissThisRail {...props} /> : null;
}

function MissThisRail({ products, title, canAdd, onAdd }: MissThisProps) {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const headingId = useId();
  const { railRef, ...rail } = useRail<HTMLUListElement>(12);
  const overflows = !(rail.atStart && rail.atEnd);
  // Item impressions and clicks, each with how the card got into the rail (pinned / together /
  // add-on), as Swiss Arabian's MissThisSwiper does (QA-70).
  const { ref, onClickCapture } = useRecommendationTracking<HTMLElement>(
    "bag_add_ons",
    products.map((product) => ({
      id: product.id,
      variantId: product.variantId,
      sku: product.sku,
      slug: product.slug,
      railSource: railSourceOf(product),
    })),
  );
  return (
    <section ref={ref} onClickCapture={onClickCapture} aria-labelledby={headingId} className="bg-sapil-white rounded-[24px] p-[20px] max-900:rounded-[20px] max-900:p-[16px]">
      <div className="flex items-center justify-between gap-[12px] mb-[12px]">
        <h2 id={headingId} className="font-sapil-sans font-[700] text-[17px] tracking-[-.01em]">
          {title ? <bdi>{title}</bdi> : t("checkout.missThis")}
        </h2>
        {/* Phones swipe the row: no arrows there (owner 2026-12-14); tablets and desktops keep them. */}
        {overflows ? (
          <div className={RAIL_HEAD_DESKTOP_ONLY}>
            <RailControls atStart={rail.atStart} atEnd={rail.atEnd} prev={rail.prev} next={rail.next} />
          </div>
        ) : null}
      </div>
      <ul
        ref={railRef}
        className="list-none flex gap-[12px] overflow-x-auto pb-[4px] snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {products.map((product, index) => {
          const addable = canAdd(product);
          return (
            <li
              key={product.id}
              data-rec-index={index}
              className="snap-start shrink-0 w-[240px] flex items-center gap-[12px] border border-sapil-line rounded-[16px] p-[10px]"
            >
              <span className="w-[56px] h-[56px] shrink-0 rounded-[12px] bg-sapil-tile grid place-items-center overflow-hidden">
                {product.imageUrl ? (
                  <SizedImage width={56} src={product.imageUrl} alt="" className="h-[86%] object-contain" />
                ) : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-[600] leading-[1.3] line-clamp-2">{product.title}</span>
                <MissThisPrice product={product} money={money} was={t("product.was")} />
              </span>
              <button
                type="button"
                disabled={!addable}
                onClick={() => onAdd(product)}
                title={addable ? undefined : t("checkout.missUnavailable", { name: product.title })}
                aria-label={addable ? t("checkout.missAdd", { name: product.title }) : t("checkout.missUnavailable", { name: product.title })}
                className="w-[36px] h-[36px] shrink-0 rounded-full border border-sapil-line-2 grid place-items-center text-[20px] leading-none hover:border-sapil-accent hover:text-sapil-accent disabled:opacity-40 disabled:cursor-not-allowed"
              >
                +
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ——— store credit (Swiss `StoreCreditOption`), shared rule and words ——— */

export function StoreCreditBox(props: StoreCreditOptionProps) {
  const option = useStoreCreditOption(props);
  if (!option) return null;
  return (
    <div className="mb-[20px] rounded-[16px] border border-sapil-line-2 px-[16px] py-[14px]" data-store-credit="">
      <Checkbox
        className="!mt-0 !items-start [&>span]:min-w-0 [&>span]:flex-1"
        checked={option.selected}
        disabled={option.disabled}
        aria-busy={option.busy || undefined}
        onChange={(event) => option.toggle(event.target.checked)}
      >
        <b className="flex justify-between gap-[12px] font-[600] text-sapil-ink">
          <span>{option.label}</span>
          <bdi className="shrink-0 tabular-nums">{option.balance}</bdi>
        </b>
        <small className="block text-[12px] text-sapil-ink-2">{option.note}</small>
      </Checkbox>
      {option.error ? (
        <p role="alert" className="mt-[8px] text-[13px] text-sapil-sale">
          {option.error}
        </p>
      ) : null}
    </div>
  );
}

/* ——— gift card (Swiss `GiftCardForm`), shared mutations ——— */

const GIFT_CARD_CODES = new Set([
  "GIFT_CARD_NOT_FOUND",
  "GIFT_CARD_INACTIVE",
  "GIFT_CARD_EXPIRED",
  "GIFT_CARD_ALREADY_APPLIED",
  "GIFT_CARD_INSUFFICIENT_BALANCE",
  "GIFT_CARD_NOT_APPLICABLE",
  "GIFT_CARD_REQUIRES_LOGIN",
  "GIFT_CARD_USAGE_LIMIT_REACHED",
  "PRICING_CHANGED",
  "REDEMPTION_EXPIRED",
]);

/** The backend's gift card error in the shopper's language. */
export function giftCardErrorText(t: SapilTranslator, error: unknown): string {
  const code = error instanceof ApiClientError ? error.code?.trim().toUpperCase() : undefined;
  if (code && GIFT_CARD_CODES.has(code)) return t(`checkout.giftCardErr_${code}` as SapilCopyKey);
  return t("checkout.giftCardError");
}

export function GiftCardBox({
  cards,
  currency,
  checkoutSessionId,
  onCheckoutSession,
}: {
  cards: ReturnType<typeof visibleGiftCards>;
  currency: string | null;
  checkoutSessionId?: string | null;
  onCheckoutSession?: (session: CheckoutSessionResponse) => void | Promise<void>;
}) {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const { apply, remove, balance, cartId, checkoutSessionId: sessionId } = useGiftCardMutations({
    checkoutSessionId,
    onCheckoutSession,
  });
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const ready = Boolean(sessionId || cartId);
  const busy = apply.isPending || remove.isPending || balance.isPending;

  async function onApply(event: FormEvent) {
    event.preventDefault();
    const next = code.trim();
    if (!next || !ready) return;
    setError(null);
    setNote(null);
    try {
      await apply.mutateAsync(next);
      setCode("");
    } catch (err) {
      setError(giftCardErrorText(t, err));
    }
  }

  async function onRemove(usageId?: string | null) {
    setError(null);
    try {
      await remove.mutateAsync(usageId);
    } catch (err) {
      setError(giftCardErrorText(t, err));
    }
  }

  async function onCheck() {
    const next = code.trim();
    if (!next) {
      setNote(null);
      setError(t("checkout.giftCardNeedCode"));
      return;
    }
    setError(null);
    try {
      const result = await balance.mutateAsync(next);
      const remaining = Number(result.remainingBalance);
      const label = result.maskedCode || t("checkout.giftCardTitle");
      setNote(
        Number.isFinite(remaining)
          ? t("checkout.giftCardBalance", { code: label, amount: money(remaining, result.currencyCode || currency) })
          : t("checkout.giftCardChecked", { code: label }),
      );
    } catch (err) {
      setNote(null);
      setError(giftCardErrorText(t, err));
    }
  }

  return (
    <div className="mt-[18px]">
      <p className="text-[14px] font-[600] mb-[8px]">{t("checkout.giftCardTitle")}</p>
      {cards.map((card, index) => {
        const amount = Number(card.amount);
        return (
          <div
            key={card.usageId ?? card.maskedCode ?? index}
            className="flex items-center gap-[12px] py-[8px] px-[12px] mb-[8px] rounded-[12px] bg-sapil-ok-soft text-[14px]"
          >
            <span className="flex-1 min-w-0">
              <b className="block font-[600]" dir="ltr">
                {card.maskedCode || t("checkout.giftCardTitle")}
              </b>
              <small className="block text-[12px] text-sapil-ink-2">{t("checkout.giftCardApplied")}</small>
            </span>
            {amount > 0 ? (
              <span className="font-[600] text-sapil-ok tabular-nums">−{money(amount, card.currencyCode || currency)}</span>
            ) : null}
            <button
              type="button"
              className={cx(buttonClass("link"), "!text-[13px]")}
              onClick={() => void onRemove(card.usageId)}
              disabled={busy}
            >
              {remove.isPending ? t("checkout.promoRemoving") : t("checkout.promoRemove")}
            </button>
          </div>
        );
      })}
      <form className="flex gap-[8px]" onSubmit={(event) => void onApply(event)} noValidate>
        <label className="sr-only" htmlFor="co-giftcard">
          {t("checkout.giftCardLabel")}
        </label>
        <input
          id="co-giftcard"
          name="gift-card"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="characters"
          autoCorrect="off"
          enterKeyHint="done"
          dir="ltr"
          placeholder={t("checkout.giftCardPlaceholder")}
          aria-invalid={error ? true : undefined}
          aria-describedby="co-giftcard-msg"
          value={code}
          disabled={busy || !ready}
          onChange={(event) => {
            setCode(event.target.value);
            if (error) setError(null);
            if (note) setNote(null);
          }}
          className="h-[46px] rounded-[14px] border border-sapil-line-2 bg-sapil-card px-[16px] font-sapil-sans text-[15px] text-sapil-ink w-full min-w-0 placeholder:text-[#757575] text-start [transition:border-color_.18s,box-shadow_.18s] focus:outline-none focus:border-sapil-accent focus:shadow-[0_0_0_3px_var(--sapil-accent-soft)]"
        />
        <Button type="submit" variant="line" disabled={busy || !ready || !code.trim()} className="!h-[46px] !px-[18px] shrink-0">
          {apply.isPending ? t("checkout.promoApplying") : t("checkout.promoApply")}
        </Button>
      </form>
      <button type="button" className={cx(buttonClass("link"), "!text-[13px] mt-[6px]")} onClick={() => void onCheck()} disabled={busy}>
        {balance.isPending ? t("checkout.giftCardChecking") : t("checkout.giftCardCheck")}
      </button>
      <p
        id="co-giftcard-msg"
        aria-live="polite"
        className={cx("text-[13px] mt-[6px] empty:hidden", error ? "text-sapil-sale" : "text-sapil-ink-2")}
      >
        {error ?? note}
      </p>
    </div>
  );
}

/* ——— points this order earns (Swiss `EarnPreviewNote`), only while loyalty is on ——— */

export function EarnNote({ preview }: { preview: LoyaltyEarnPreviewView | null | undefined }) {
  const t = useSapilCopy();
  if (!brandFeatureEnabled("loyalty") || !preview?.enabled) return null;
  return (
    <p className="mt-[12px] text-[13px] text-sapil-ink-2" data-testid="earn-preview">
      {t("checkout.earnPoints", { points: formatPoints(preview.estimatedPoints) })}
    </p>
  );
}
