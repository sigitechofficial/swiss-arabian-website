"use client";

import { DecisionChangeList, DecisionDialog, DecisionTotals } from "@/components/ui/DecisionDialog";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { OrderChanges } from "../utils/orderChanges";

type Props = {
  changes: OrderChanges;
  /** Place the order as it is now (same details). */
  onConfirm: () => void;
  /** Close and review the bag / checkout first. */
  onReview: () => void;
  /** Leave checkout for the bag (nothing can be ordered). */
  onBackToBag: () => void;
};

/**
 * "Your order has changed" (checkout QA-048), both brands: the order was not placed because the
 * order changed while the shopper was checking out (an offer ended, a price changed, an item went
 * out of stock, a gift card stopped working, the bag itself changed). Says exactly what changed, one row each, then the old and
 * new totals; the shopper pays the new total or reviews first. Nothing is charged until they
 * choose. On the shared decision dialog (owner, 2026-12-12), in each brand's look.
 */
export function OrderChangedModal({ changes, onConfirm, onReview, onBackToBag }: Props) {
  const copy = useShopCopy();
  const money = (amount: number) => formatMoney(amount, changes.currency);

  const rows = [
    ...changes.removed.map((item) => ({
      key: `removed-${item.sku}`,
      text: copy("checkout.orderChanged.removed", { name: item.name }),
    })),
    ...changes.added.map((item) => ({
      key: `added-${item.sku}`,
      text: copy("checkout.orderChanged.added", { name: item.name }),
      to: item.amount > 0 ? `+${money(item.amount)}` : undefined,
    })),
    ...changes.quantityChanged.map((item) => ({
      key: `quantity-${item.sku}`,
      text: copy("checkout.orderChanged.quantity", { name: item.name }),
      from: String(item.from),
      to: String(item.to),
    })),
    ...changes.repriced.map((item) => ({
      key: `repriced-${item.sku}`,
      text: copy("checkout.orderChanged.repricedItem", { name: item.name }),
      from: money(item.from),
      to: money(item.to),
    })),
    ...(changes.delivery
      ? [
          {
            key: "delivery",
            text: copy("checkout.orderChanged.delivery"),
            from: changes.delivery.from > 0 ? money(changes.delivery.from) : copy("orders.free"),
            to: changes.delivery.to > 0 ? money(changes.delivery.to) : copy("orders.free"),
          },
        ]
      : []),
    ...changes.offersEnded.map((offer) => ({
      key: `ended-${offer}`,
      text: copy("checkout.orderChanged.offerEnded", { offer }),
    })),
    ...changes.offersAdded.map((offer) => ({
      key: `added-offer-${offer}`,
      text: copy("checkout.orderChanged.offerAdded", { offer }),
    })),
    ...changes.giftCardsRemoved.map((code) => ({
      key: `gift-card-${code}`,
      text: copy("checkout.orderChanged.giftCardRemoved", { code }),
    })),
    ...(changes.storeCredit
      ? [
          {
            key: "store-credit",
            text: copy("checkout.orderChanged.storeCredit"),
            from: money(changes.storeCredit.from),
            to: money(changes.storeCredit.to),
          },
        ]
      : []),
  ];
  const payNow = changes.amountPayable?.to ?? changes.total.to;

  if (changes.nothingOrderable) {
    return (
      <DecisionDialog
        open
        title={copy("checkout.orderChanged.title")}
        intro={copy("checkout.orderChanged.nothingOrderable")}
        primary={{ label: copy("checkout.orderChanged.backToBag"), onClick: onBackToBag }}
        onDismiss={onBackToBag}
      >
        <DecisionChangeList rows={rows} />
      </DecisionDialog>
    );
  }

  return (
    // Escape, Back and the backdrop are "Review" (the safe answer); focus starts on the title,
    // never on Pay: a held or repeated Enter must not confirm a higher total unread (UAE-G378).
    <DecisionDialog
      open
      title={copy("checkout.orderChanged.title")}
      intro={copy("checkout.orderChanged.intro")}
      primary={{ label: copy("checkout.orderChanged.pay", { amount: money(payNow) }), onClick: onConfirm }}
      secondary={{ label: copy("checkout.orderChanged.review"), onClick: onReview }}
      onDismiss={onReview}
    >
      <div data-order-changed-modal>
        <DecisionChangeList rows={rows} />
        <DecisionTotals
          rows={[
            {
              key: "total",
              label: copy("checkout.orderChanged.total"),
              from: changes.total.from !== changes.total.to ? money(changes.total.from) : undefined,
              to: money(changes.total.to),
            },
            ...(changes.amountPayable
              ? [
                  {
                    key: "payable",
                    label: copy("checkout.orderChanged.amountPayable"),
                    from:
                      changes.amountPayable.from !== changes.amountPayable.to
                        ? money(changes.amountPayable.from)
                        : undefined,
                    to: money(changes.amountPayable.to),
                  },
                ]
              : []),
          ]}
        />
      </div>
    </DecisionDialog>
  );
}
