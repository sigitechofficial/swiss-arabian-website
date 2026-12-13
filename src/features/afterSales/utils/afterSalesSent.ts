import type { Translator } from "@/lib/i18n/messages";

/** Where a request just sent stands, as the page right after sending tells it (D147). */
export type SentStage = "approved" | "review" | "declined";

const APPROVED = new Set([
  "APPROVED",
  "RETURN_SHIPMENT_PENDING",
  "RETURN_SHIPMENT_CREATED",
  "WAITING_FOR_RETURN",
  "WAITING_FOR_ORIGINAL_RETURN",
  "EXCHANGE_PENDING",
  "IN_PROGRESS",
]);
const DECLINED = new Set(["REJECTED", "CANCELLED"]);

export function sentStage(status: string | null | undefined): SentStage {
  const code = status?.toUpperCase() ?? "";
  if (APPROVED.has(code)) return "approved";
  if (DECLINED.has(code)) return "declined";
  return "review";
}

/**
 * The page right after a return or exchange is sent, both brands (D147): the title and the next
 * step follow the request's status, so an approved return no longer reads "requested" above
 * "Approved.". It promises no email: the create answer does not say one is sent (see D140).
 */
export function afterSalesSentCopy(
  kind: "return" | "exchange",
  status: string | null | undefined,
  t: Translator,
): { title: string; next: string } {
  const stage = sentStage(status);
  return {
    title: t(`afterSales.flow.done.${kind}Title.${stage}`),
    next: t(`afterSales.flow.done.next.${stage}`),
  };
}
