"use client";

import type { ReactNode } from "react";
import { BagLine, Button, Drawer, FreeDeliveryCard, SummaryRow } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx, DefaultLink, type SapilLinkComponent } from "../../ui/shared";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { BundleTag } from "@/features/cart/utils/bundleTags";
import { BusyLabel, busyButtonProps } from "@/components/ui/BusyContent";

/** One bag line, ready to show (prices already formatted). */
export type SapilBagLineData = {
  key: string;
  name: string;
  href: string;
  imageSrc?: string;
  /** "Juicy Pleasures · AED 63 each" */
  detail: ReactNode;
  tile?: string;
  quantity: number;
  max?: number;
  unavailable?: boolean;
  total: ReactNode;
  was?: ReactNode;
  tags?: BundleTag[];
  stockNote?: string;
  /** which offers changed this line's price and by how much (shared LineOfferTags, QA-85) */
  offerTags?: ReactNode;
};

export type SapilBagGiftData =
  | { kind: "notice"; key: string; message: string }
  | { kind: "choose"; key: string; onChoose: () => void }
  | {
      kind: "awarded";
      key: string;
      gifts: Array<{ key: string; name: string; imageSrc?: string; quantity: number; listPrice?: ReactNode }>;
      onChange?: () => void;
    };

/**
 * The free-delivery card. `method` names the delivery method when free delivery is that method's
 * own threshold (another method may still charge, UAE-G449); null for a free-delivery offer.
 */
export type SapilFreeDelivery =
  | { state: "start"; threshold: ReactNode; method: string | null }
  | { state: "progress"; remaining: ReactNode; threshold: ReactNode; percent: number; method: string | null }
  | { state: "unlocked"; method: string | null };

export type SapilBagDrawerViewProps = {
  open: boolean;
  onClose: () => void;
  count: number;
  /** hidden when the market has no free-delivery threshold */
  freeDelivery: SapilFreeDelivery | null;
  lines: SapilBagLineData[];
  gifts?: SapilBagGiftData[];
  onQuantityChange: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  subtotal: ReactNode;
  /** full price struck before the subtotal when a discount applies */
  subtotalWas?: ReactNode;
  delivery: ReactNode;
  total: ReactNode;
  /** "Total savings": the sum of the lines' offer tags (QA-85); none when nothing is saved */
  savings?: { label: string; value: ReactNode } | null;
  /** promotion progress: the tiered rail (SapilPromoProgress) */
  promoNote?: ReactNode;
  /** reward points: using them, or a link to use them on the bag page */
  pointsNote?: ReactNode;
  /** Tabby's official snippet for the total (only where checkout offers Tabby) */
  payLater?: ReactNode;
  /** under the lines: picks that unlock the next reward (SapilQuickAdd) */
  afterLines?: ReactNode;
  /** in the empty bag: suggestions to start again (SapilEmptyBagPicks) */
  emptyExtra?: ReactNode;
  /** above the totals: offers applied to the bag (SapilAppliedOffers) */
  applied?: ReactNode;
  /** under checkout: the market's return terms line */
  termsNote?: ReactNode;
  /** top of the drawer: a payment for this bag was started and not finished */
  notice?: ReactNode;
  checkoutHref: string;
  checkoutBlocked?: boolean;
  syncing?: boolean;
  shopHref: string;
  LinkComponent?: SapilLinkComponent;
};

/** v9 bag drawer (`.drawer`): free-delivery card, linked lines with tinted steppers, totals, checkout. */
export function SapilBagDrawerView({
  open,
  onClose,
  count,
  freeDelivery,
  lines,
  gifts = [],
  onQuantityChange,
  onRemove,
  subtotal,
  subtotalWas,
  delivery,
  total,
  savings,
  promoNote,
  pointsNote,
  payLater,
  afterLines,
  emptyExtra,
  applied,
  termsNote,
  notice,
  checkoutHref,
  checkoutBlocked = false,
  syncing = false,
  shopHref,
  LinkComponent,
}: SapilBagDrawerViewProps) {
  const t = useSapilCopy();
  const Link = LinkComponent ?? DefaultLink;
  const empty = lines.length === 0;

  const ship = freeDelivery ? <SapilFreeDeliveryCard freeDelivery={freeDelivery} /> : undefined;

  const footer = empty ? undefined : (
    <>
      {/* The tiered progress (steps, rewards, meter): it announces its own changes. */}
      {promoNote ? <div className="mb-[10px] empty:hidden">{promoNote}</div> : null}
      {applied}
      <SummaryRow
        label={t("bag.subtotal")}
        value={
          <>
            {subtotalWas ? (
              <s className="me-[6px] text-[13px] font-[400] text-sapil-muted">
                <span className="sr-only">{t("bag.was")} </span>
                {subtotalWas}
              </s>
            ) : null}
            {subtotal}
          </>
        }
      />
      <SummaryRow label={t("bag.delivery")} value={delivery} />
      {pointsNote ? <p className="text-[13px] text-sapil-ink-2 mb-[6px]">{pointsNote}</p> : null}
      <SummaryRow label={t("bag.total")} value={total} variant="total" />
      {savings ? <SummaryRow label={savings.label} value={savings.value} variant="save" /> : null}
      {payLater ? <div className="mb-[10px]">{payLater}</div> : null}
      <Link
        href={checkoutHref}
        aria-disabled={checkoutBlocked || undefined}
        onClick={(event) => {
          if (checkoutBlocked) {
            event.preventDefault();
            return;
          }
          onClose();
        }}
        {...busyButtonProps(syncing)}
        className={cx(
          buttonClass("dark"),
          "relative w-full overflow-hidden !h-[44px]",
          // A sync is a short wait, shown by the sweep; only a real block fades the button (QA-72).
          checkoutBlocked && !syncing && "opacity-50 cursor-not-allowed",
          syncing && "cursor-progress",
        )}
      >
        <BusyLabel fill busy={syncing} status={t("bag.updatingBag")}>
          {t("bag.checkout")}
        </BusyLabel>
      </Link>
      <button
        type="button"
        onClick={onClose}
        className={cx(buttonClass("link"), "table mx-auto mt-[8px] !text-[13px] leading-[1.3]")}
      >
        {t("bag.continueShopping")}
      </button>
      {termsNote}
    </>
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t("bag.title")}
      count={count ? { value: count, label: t("bag.titleWithCount", { count }) } : undefined}
      closeLabel={t("bag.close")}
      ship={ship}
      footer={footer}
    >
      {notice}
      {empty ? (
        <div className="text-center py-[64px] text-sapil-ink-2">
          <b className="block font-sapil-serif font-[400] text-[26px] text-sapil-ink mb-[8px]">{t("bag.emptyTitle")}</b>
          {t("bag.emptyBody")}
          <Button href={shopHref} LinkComponent={Link} onClick={onClose} className="!flex w-fit mx-auto mt-[24px]">
            {t("bag.emptyCta")}
          </Button>
          {emptyExtra ? <div className="text-start mt-[40px]">{emptyExtra}</div> : null}
        </div>
      ) : (
        <>
          {lines.map((line) => (
            <BagLine
              key={line.key}
              name={line.name}
              href={line.href}
              imageSrc={line.imageSrc}
              detail={line.detail}
              tile={line.tile}
              quantity={line.quantity}
              max={line.max}
              disabled={line.unavailable}
              onQuantityChange={(next) => (next < 1 ? onRemove(line.key) : onQuantityChange(line.key, next))}
              total={line.total}
              was={line.was}
              onRemove={() => onRemove(line.key)}
              LinkComponent={Link}
              labels={{
                remove: t("bag.remove"),
                removeItem: t("bag.removeItem", { name: line.name }),
                was: t("bag.was"),
                stepper: {
                  group: t("bag.quantity", { name: line.name }),
                  decrease: t("bag.decrease", { name: line.name }),
                  increase: t("bag.increase", { name: line.name }),
                  remove: t("bag.removeItem", { name: line.name }),
                },
              }}
              extra={<LineNotes line={line} />}
            />
          ))}
          {gifts.map((gift) => (
            <GiftRow key={gift.key} gift={gift} />
          ))}
          {afterLines}
        </>
      )}
    </Drawer>
  );
}

function LineNotes({ line }: { line: SapilBagLineData }) {
  const t = useSapilCopy();
  if (!line.offerTags && !line.tags?.length && !line.stockNote && !line.unavailable) return null;
  return (
    <span className="block mt-[6px] text-[12px] leading-[1.4]">
      {line.offerTags}
      {line.tags?.length ? (
        <span className="flex flex-wrap gap-[4px]">
          {line.tags.map((tag) => (
            <span
              key={tag.text}
              className={cx(
                "py-[2px] px-[8px] rounded-full",
                tag.strong ? "bg-sapil-ok-soft text-sapil-ok font-[600]" : "bg-sapil-p-sand text-sapil-ink-2",
              )}
            >
              {tag.text}
            </span>
          ))}
        </span>
      ) : null}
      {line.unavailable ? <span className="block text-sapil-sale">{t("bag.unavailableNote")}</span> : null}
      {line.stockNote ? (
        <span className="block text-sapil-muted" role="status">
          {line.stockNote}
        </span>
      ) : null}
    </span>
  );
}

function GiftRow({ gift }: { gift: SapilBagGiftData }) {
  const t = useSapilCopy();
  if (gift.kind === "notice") {
    return (
      <p className="py-[12px] text-[13px] text-sapil-ink-2 border-b border-sapil-line" role="status">
        {gift.message}
      </p>
    );
  }
  if (gift.kind === "choose") {
    return (
      <div className="flex items-center justify-between gap-[12px] my-[12px] py-[12px] px-[14px] rounded-[14px] bg-sapil-p-mint">
        <b className="text-[14px] font-[600]">{t("bag.giftWaiting")}</b>
        <button type="button" onClick={gift.onChoose} className={cx(buttonClass("add"), "!h-[36px]")}>
          {t("bag.giftChoose")}
        </button>
      </div>
    );
  }
  return (
    <div>
      {gift.gifts.map((item) => (
        <div
          key={item.key}
          aria-label={t("bag.giftItem", { name: item.name })}
          role="group"
          className="grid grid-cols-[72px_minmax(0,1fr)_auto] gap-[14px] py-[16px] border-b border-sapil-line items-center"
        >
          <span className="aspect-square rounded-sapil-sm bg-sapil-p-mint grid place-items-center">
            {item.imageSrc ? (
              // eslint-disable-next-line @next/next/no-img-element -- gift thumbnails come from the catalog search
              <img src={item.imageSrc} alt="" className="h-[84%] object-contain" />
            ) : null}
          </span>
          <span>
            <b className="font-sapil-serif font-[400] text-[18px] block leading-[1.2]">{item.name}</b>
            <small className="text-[13px] text-sapil-muted">
              <span className="me-[6px] py-[1px] px-[8px] rounded-full bg-sapil-ok-soft text-sapil-ok font-[600]">
                {t("bag.giftTag")}
              </span>
              {t("bag.giftQty", { count: item.quantity })}
            </small>
          </span>
          <span className="text-end font-[600] tabular-nums">
            {t("bag.giftFree")}
            {item.listPrice ? (
              <s className="block text-[13px] font-[400] text-sapil-muted">
                <span className="sr-only">{t("bag.was")} </span>
                {item.listPrice}
              </s>
            ) : null}
          </span>
        </div>
      ))}
      {gift.onChange ? (
        <button type="button" onClick={gift.onChange} className={cx(buttonClass("link"), "mt-[10px] !text-[13px]")}>
          {t("bag.giftChange")}
        </button>
      ) : null}
    </div>
  );
}

/**
 * The free-delivery card (v9 `.ship`) in its three states: an empty bag's invitation, progress, and
 * unlocked. One component for the drawer and the bag page (Azure decision-5 re-test: the bag page had
 * none).
 */
export function SapilFreeDeliveryCard({ freeDelivery }: { freeDelivery: SapilFreeDelivery }) {
  const t = useSapilCopy();
  return (
    freeDelivery.state === "unlocked" ? (
      <FreeDeliveryCard
        percent={100}
        unlocked
        title={freeDelivery.method ? t("bag.shipUnlockedMethod", { method: freeDelivery.method }) : t("bag.shipUnlocked")}
        detail={freeDelivery.method ? t("bag.shipUnlockedMethodDetail") : t("bag.shipUnlockedDetail")}
        badge={t("bag.shipFree")}
        progressLabel={t("bag.shipProgress")}
      />
    ) : freeDelivery.state === "start" ? (
      <FreeDeliveryCard
        percent={0}
        title={
          freeDelivery.method
            ? t("bag.shipFreeFromMethod", { amount: String(freeDelivery.threshold), method: freeDelivery.method })
            : t("bag.shipFreeFrom", { amount: String(freeDelivery.threshold) })
        }
        detail={t("bag.shipStart")}
        badge="0%"
        progressLabel={t("bag.shipProgress")}
      />
    ) : (
      <FreeDeliveryCard
        percent={freeDelivery.percent}
        title={
          freeDelivery.method
            ? t("bag.shipAddMethod", { amount: String(freeDelivery.remaining), method: freeDelivery.method })
            : t("bag.shipAdd", { amount: String(freeDelivery.remaining) })
        }
        detail={t("bag.shipOnOrdersFrom", { amount: String(freeDelivery.threshold) })}
        progressLabel={t("bag.shipProgress")}
      />
    )
  );
}
