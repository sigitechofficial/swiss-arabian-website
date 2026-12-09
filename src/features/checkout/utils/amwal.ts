import type { PaymentMethodOption } from "../types/checkout";

/**
 * Amwal (Saudi hosted payment link: card in full or 0% bank instalments, chosen
 * on Amwal's page). Told apart by its codes, never by its name.
 */
export function isAmwalPaymentMethod(
  method: Pick<PaymentMethodOption, "providerCode" | "methodCode">,
): boolean {
  return (
    method.providerCode?.toLowerCase() === "amwal" ||
    (method.methodCode ?? "").toLowerCase().startsWith("amwal")
  );
}

/** Amwal's hosted pages only ever live on HTTPS *.amwal.tech (e.g. pay.sa.amwal.tech). */
export function isAmwalCheckoutUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && /(^|\.)amwal\.tech$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}
