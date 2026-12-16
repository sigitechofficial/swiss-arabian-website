import { acceptedCardsLine, cardBrandName } from "@/features/checkout/utils/acceptedCards";
import type { PaymentMethodOption } from "@/features/checkout/types/checkout";
import type { SapilTranslator } from "../../i18n/SapilCopy";

/** Sapil's words for each card scheme (its Arabic pages write them in Arabic). */
const SAPIL_CARD_NAMES = {
  VISA: "checkout.cardBrandVisa",
  MASTERCARD: "checkout.cardBrandMastercard",
  AMEX: "checkout.cardBrandAmex",
  JAYWAN: "checkout.cardBrandJaywan",
  MADA: "checkout.cardBrandMada",
  OMANNET: "checkout.cardBrandOmannet",
  MAESTRO: "checkout.cardBrandMaestro",
  JCB: "checkout.cardBrandJcb",
  UNIONPAY: "checkout.cardBrandUnionpay",
  DISCOVER: "checkout.cardBrandDiscover",
  DINERS: "checkout.cardBrandDiners",
} as const;

/**
 * D218: the cards a payment method takes, in Sapil's words ("Visa, Mastercard, American Express,
 * Jaywan"; "فيزا، ماستركارد…" in Arabic), from the market's own list set in the admin. "" when
 * the method lists none.
 */
export function sapilCardsLine(
  method: Pick<PaymentMethodOption, "acceptedCardBrands"> | null | undefined,
  t: SapilTranslator,
): string {
  return acceptedCardsLine(
    method,
    (code) => {
      const key = SAPIL_CARD_NAMES[code as keyof typeof SAPIL_CARD_NAMES];
      return key ? t(key) : cardBrandName(code);
    },
    t("checkout.cardBrandSeparator"),
  );
}
