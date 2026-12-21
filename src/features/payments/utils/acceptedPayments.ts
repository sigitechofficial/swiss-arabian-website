import { tidyCardLabel } from "@/features/checkout/utils/acceptedCards";
import type { Translator } from "@/lib/i18n/messages";
import type { PaymentBadgeGroups } from "@/lib/site/siteIntegrations.types";

/** One way to pay the market's checkout offers, worded for the account Payments page. */
export type AcceptedPaymentItem = { key: string; title: string; body: string };

/**
 * UAE-G1230: "Accepted at checkout", from the market's own payment setup (Admin > Payments; the
 * same badges as the footer and checkout), never a fixed list. Cards are named by the backend's
 * card catalogue and joined with the page language's separator; each other kind shows only where
 * the market offers it. Nothing set up: no items (the page then shows no block).
 */
export function acceptedPaymentItems(
  groups: PaymentBadgeGroups,
  names: Readonly<Record<string, string>>,
  t: Translator,
): AcceptedPaymentItem[] {
  const nameOf = (code: string) => names[code]?.trim() || tidyCardLabel(code);
  const items: AcceptedPaymentItem[] = [];
  if (groups.cards.length) {
    items.push({
      key: "cards",
      title: t("payments.cards"),
      body: t("payments.cardsList", {
        cards: groups.cards.map(nameOf).join(t("checkout.pay.cardSeparator")),
      }),
    });
  }
  if (groups.wallets.length) {
    items.push({
      key: "wallets",
      title: groups.wallets.map(nameOf).join(t("checkout.pay.cardSeparator")),
      body: t("payments.walletsText"),
    });
  }
  for (const code of groups.payLater) {
    if (code === "TABBY") {
      items.push({ key: code, title: t("payments.tabby"), body: t("payments.tabbyText") });
    } else if (code === "TAMARA") {
      items.push({ key: code, title: t("payments.tamara"), body: t("payments.tamaraText") });
    } else {
      items.push({ key: code, title: nameOf(code), body: t("payments.payLaterText") });
    }
  }
  if (groups.cashOnDelivery) {
    items.push({ key: "cash", title: t("payments.cod"), body: t("payments.codText") });
  }
  return items;
}
