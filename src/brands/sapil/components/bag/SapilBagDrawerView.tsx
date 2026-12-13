"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { ReactNode } from "react";
import { BagLine, Button, Drawer, FreeDeliveryCard, SummaryRow } from "../../ui";
import { SapilGiftRow } from "./SapilGiftRow";
import { buttonClass } from "../../ui/Button";
import { cx, DefaultLink, type SapilLinkComponent } from "../../ui/shared";
import { useSapilCopy, useSapilHasOwnText } from "../../i18n/SapilCopy";
import { firstOwnText } from "@/lib/i18n/messages";
import type { BundleLinePill as BundleLinePillFact } from "@/features/promotions/utils/setBundlePresentation";
import { SapilBundlePill } from "./SapilOfferTags";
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
  /** the line's bundle pill (shared wording, QA-122) */
  pill?: BundleLinePillFact | null;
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
      gifts: Array<{ key: string; name: string; imageSrc?: string; quantity: number; listPrice?: ReactNode; href?: string }>;
      onChange?: () => void;
    };

/**
 * The free-delivery card. `method` names the delivery method when free delivery is that method's
 * own threshold (another method may still charge, UAE-G449); null for a free-delivery offer.
 */
export type SapilFreeDelivery =
  | { state: "start"; threshold: ReactNode; method: string | null }
  | {
      state: "progress";
      remaining: ReactNode;
      threshold: ReactNode;
      percent: number;
      method: string | null;
      /** UAE-G1075: say it counts what is paid (a code makes offer goals count another total). */
      countsPaid?: boolean;
    }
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
  /** The Delivery row's name: "Standard delivery" while it is the bag's estimate. */
  deliveryLabel?: string;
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
  deliveryLabel,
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
      <SummaryRow label={deliveryLabel ?? t("bag.delivery")} value={delivery} />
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
            <SapilGiftRow key={gift.key} gift={gift} />
          ))}
          {afterLines}
        </>
      )}
    </Drawer>
  );
}

function LineNotes({ line }: { line: SapilBagLineData }) {
  const t = useSapilCopy();
  if (!line.offerTags && !line.pill && !line.stockNote && !line.unavailable) return null;
  return (
    <span className="block mt-[6px] text-[12px] leading-[1.4]">
      {line.offerTags}
      <SapilBundlePill pill={line.pill} />
      {line.unavailable ? <span className="block text-sapil-sale">{t("bag.unavailableNote")}</span> : null}
      {line.stockNote ? (
        <span className="block text-sapil-muted" role="status">
          {line.stockNote}
        </span>
      ) : null}
    </span>
  );
}

/**
 * The free-delivery card (v9 `.ship`) in its three states: an empty bag's invitation, progress, and
 * unlocked. One component for the drawer and the bag page (Azure decision-5 re-test: the bag page had
 * none).
 */
export function SapilFreeDeliveryCard({ freeDelivery }: { freeDelivery: SapilFreeDelivery }) {
  const t = useSapilCopy();
  const shopCopy = useShopCopy();
  const hasOwn = useSapilHasOwnText();
  const method = freeDelivery.method;
  // A sentence naming the method only where this language has it: otherwise the plain sentence,
  // whole, and the method's own name as the detail (B13-6: "Free توصيل عادي unlocked").
  const named = (namedKey: Parameters<typeof hasOwn>[0], plainKey: Parameters<typeof hasOwn>[0]) =>
    method ? firstOwnText(hasOwn, [namedKey, plainKey] as const) === namedKey : false;
  const unlockedNamed = named("bag.shipUnlockedMethod", "bag.shipUnlocked");
  return (
    freeDelivery.state === "unlocked" ? (
      <FreeDeliveryCard
        percent={100}
        unlocked
        title={unlockedNamed ? t("bag.shipUnlockedMethod", { method: method ?? "" }) : t("bag.shipUnlocked")}
        detail={
          unlockedNamed
            ? t("bag.shipUnlockedMethodDetail")
            : method
              ? method
              : t("bag.shipUnlockedDetail")
        }
        badge={t("bag.shipFree")}
        progressLabel={t("bag.shipProgress")}
      />
    ) : freeDelivery.state === "start" ? (
      <FreeDeliveryCard
        percent={0}
        title={
          named("bag.shipFreeFromMethod", "bag.shipFreeFrom")
            ? t("bag.shipFreeFromMethod", { amount: String(freeDelivery.threshold), method: method ?? "" })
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
          named("bag.shipAddMethod", "bag.shipAdd")
            ? t("bag.shipAddMethod", { amount: String(freeDelivery.remaining), method: method ?? "" })
            : t("bag.shipAdd", { amount: String(freeDelivery.remaining) })
        }
        detail={[
          t("bag.shipOnOrdersFrom", { amount: String(freeDelivery.threshold) }),
          // UAE-G1075: what the gap counts, only when offer goals count another total.
          freeDelivery.countsPaid ? shopCopy("promotions.basis.paid") : null,
        ]
          .filter(Boolean)
          .join(" ")}
        progressLabel={t("bag.shipProgress")}
      />
    )
  );
}
