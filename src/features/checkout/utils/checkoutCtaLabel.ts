import { formatMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";

/**
 * The words on the checkout's Pay / Place order button.
 * - While a bag change is worked out the button is disabled and says so ("Updating your total…"),
 *   whatever it does next: the last amount on a faded button read as a broken Pay (user, 2026-12-15;
 *   owner, 2026-12-23).
 * - "continue": the next step.
 * - Otherwise what the shopper is about to pay, on the button itself (UAE-G854); "Place order"
 *   until the checkout quote arrives.
 * Placing the order keeps this label (the button sweeps, QA-72).
 */
export function checkoutCtaLabel({
  kind,
  updating,
  amount,
  currency,
  t,
}: {
  kind: "submitting" | "place" | "continue";
  updating: boolean;
  amount: number | null;
  currency: string | null;
  t: Translator;
}): string {
  if (updating && kind !== "submitting") return t("checkout.summary.updatingTotal");
  if (kind === "continue") return t("checkout.cta.continue");
  if (amount == null) return t("checkout.cta.place");
  return t("checkout.cta.placeAmount", { amount: formatMoney(amount, currency) });
}
