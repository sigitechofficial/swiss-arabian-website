import { tidyCardLabel } from "@/features/checkout/utils/acceptedCards";

/**
 * One payment badge (a card scheme, a wallet, a pay-later brand or cash), the same picture wherever
 * the shop says what it accepts. Codes come from the market's own payment setup. The pictures are
 * activemerchant/payment_icons (MIT, licence beside them); cash is our own.
 */
/** The badge pictures by code. Their names come from the backend (UAE-G1230): no name is kept here. */
const BADGE_FILES: Readonly<Record<string, string>> = {
  VISA: "visa",
  MASTERCARD: "mastercard",
  AMEX: "amex",
  JAYWAN: "jaywan",
  MADA: "mada",
  UNIONPAY: "unionpay",
  APPLE_PAY: "apple-pay",
  GOOGLE_PAY: "google-pay",
  TABBY: "tabby",
  TAMARA: "tamara",
  PAYPAL: "paypal",
};

export function PaymentBadge({
  code,
  name,
  cashLabel,
  decorative = false,
  className = "h-6",
}: {
  code: string;
  /**
   * The badge's name from the backend's catalogues ("American Express"); without it (an older
   * backend) the code's tidy label.
   */
  name?: string;
  /** Cash on delivery in the page's language (the other names are brand names, the same everywhere). */
  cashLabel?: string;
  /** The text beside it already names the method. */
  decorative?: boolean;
  /** Its height; the width follows. */
  className?: string;
}) {
  const label = code === "CASH" ? (cashLabel ?? "") : name?.trim() || tidyCardLabel(code);
  const file = code === "CASH" ? "cash" : BADGE_FILES[code];
  if (!file) {
    // A scheme without a picture yet (OmanNet, Maestro…): its name in the same shape.
    return (
      <span
        className={`inline-grid place-items-center rounded-[3px] border border-black/10 bg-white px-1.5 text-caption leading-none font-semibold text-[var(--ink)] ${className}`}
        dir="ltr"
        aria-hidden={decorative || undefined}
      >
        {label}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small local SVG, nothing to optimise
    <img
      src={`/assets/payments/badges/${file}.svg`}
      alt={decorative ? "" : label}
      width={38}
      height={24}
      loading="lazy"
      className={`block w-auto ${className}`}
    />
  );
}
