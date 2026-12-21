import { formatMoney } from "@/lib/format/money";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import type { RequestLineView, StorefrontExchangeSummaryView, StorefrontReturnSummaryView } from "../types/afterSales";
import { distinctVariantName } from "./afterSalesFlow";

/** What a return / exchange card shows about its items and money: the same for guests, customers and every brand. */
export type RequestCardItem = { key: string; name: string; detail: string };
/** `code`: a number kept left-to-right in Arabic (tracking number). */
export type RequestCardFact = { key: "declined" | "tracking" | "refund"; label: string; value: string; code?: boolean };

type Request = StorefrontReturnSummaryView | StorefrontExchangeSummaryView;

function nameWithVariant(name: string, variantName: string | null): string {
  const variant = distinctVariantName(name, variantName);
  return variant ? `${name} · ${variant}` : name;
}

/** What is sent instead: "Same item", another size by the size alone, another product by its name. */
function insteadName(name: string, replacement: NonNullable<RequestLineView["replacement"]>, t: Translator): string {
  if (replacement.sameItem) return t("afterSales.flow.replacement.same");
  const size = distinctVariantName(replacement.name, replacement.variantName);
  return size && replacement.name === name ? size : nameWithVariant(replacement.name, replacement.variantName);
}

/** Each item with its quantity and, on an exchange, what is sent instead (its name, never its code). */
export function requestCardItems(request: Request, t: Translator): RequestCardItem[] {
  return (request.lines ?? []).map((line, index) => {
    const instead = line.replacement
      ? t("afterSales.flow.review.instead", { option: insteadName(line.name, line.replacement, t) })
      : null;
    return {
      key: `${index}-${line.name}`,
      name: nameWithVariant(line.name, line.variantName),
      detail: [t("orders.qty", { count: line.quantity }), instead].filter(Boolean).join(" · "),
    };
  });
}

/** Why it was refused, the parcel's tracking number and the refund, when there is one to tell. */
export function requestCardFacts(request: Request, t: Translator): RequestCardFact[] {
  const facts: RequestCardFact[] = [];
  const add = (key: RequestCardFact["key"], label: MessageKey, value: string, code?: boolean) =>
    facts.push({ key, label: t(label), value, ...(code ? { code } : {}) });
  if (request.declinedReason) add("declined", "afterSales.reason", request.declinedReason);
  if (request.trackingNumber) add("tracking", "track.trackingNumber", request.trackingNumber, true);
  const refund = "refund" in request ? request.refund : null;
  if (refund) {
    add("refund", "afterSales.returnResolution.REFUND", formatMoney(Number(refund.amount), refund.currencyCode));
  }
  return facts;
}
