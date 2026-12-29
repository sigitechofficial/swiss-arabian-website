import type { StoreSchema } from "@/lib/api/storeApi";
import { formatMoney } from "@/lib/format/money";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import { formatOrderDate } from "./orderStatus";

/** How to pay an order that waits for a bank transfer (ST-22); only its own shopper gets it from the server. */
export type BankTransfer = StoreSchema<"StorefrontBankTransferDto">;

const PROVIDER = "bank_transfer";

export function isBankTransferMethod(
  method: { providerCode?: string | null; methodType?: string | null } | null | undefined,
): boolean {
  return method?.methodType?.toUpperCase() === "BANK_TRANSFER" || method?.providerCode?.toLowerCase() === PROVIDER;
}

/** A payment that waits for its transfer: the money may be on its way, so nothing else is paid. */
export function isWaitingTransfer(payment: { providerCode: string; status: string }): boolean {
  return isBankTransferMethod(payment) && ["INITIATED", "SESSION_CREATED"].includes(payment.status.toUpperCase());
}

/** The last day to pay, in the page's words. It is a calendar day of the market, not a moment. */
export function transferLastDay(transfer: BankTransfer, locale: string): string {
  return transfer.lastDay
    ? formatOrderDate(`${transfer.lastDay}T00:00:00Z`, { long: true, timeZone: "UTC", locale })
    : "";
}

export type BankTransferRow = {
  key: MessageKey;
  value: string;
  /** Numbers and codes read left to right in every language. */
  ltr?: boolean;
};

/** Everything the shopper needs for the transfer, in the order a bank's form asks for it. */
export function bankTransferRows(transfer: BankTransfer, locale: string): BankTransferRow[] {
  const text = (key: MessageKey, value: string | null): BankTransferRow[] => (value ? [{ key, value }] : []);
  const code = (key: MessageKey, value: string | null, shown = value): BankTransferRow[] =>
    value ? [{ key, value: shown ?? value, ltr: true }] : [];
  const lastDay = transferLastDay(transfer, locale);
  return [
    ...code("orders.bankTransfer.amount", transfer.amount, formatMoney(Number(transfer.amount), transfer.currency)),
    ...code("orders.bankTransfer.reference", transfer.reference),
    ...(lastDay ? [{ key: "orders.bankTransfer.lastDay" as const, value: lastDay }] : []),
    ...text("orders.bankTransfer.accountName", transfer.accountName),
    ...text("orders.bankTransfer.bank", transfer.bankName),
    // In groups of four, as banks print it.
    ...code("orders.bankTransfer.iban", transfer.iban, transfer.iban?.replace(/(.{4})(?=.)/g, "$1 ")),
    ...code("orders.bankTransfer.accountNumber", transfer.accountNumber),
    ...code("orders.bankTransfer.swift", transfer.swift),
  ];
}

/** What to do and by when, above the details. */
export function bankTransferIntro(transfer: BankTransfer, t: Translator, locale: string): string {
  const date = transferLastDay(transfer, locale);
  return date ? t("orders.bankTransfer.intro", { date }) : t("orders.bankTransfer.introNoDate");
}
