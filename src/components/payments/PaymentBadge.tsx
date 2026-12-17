import { cardBrandName } from "@/features/checkout/utils/acceptedCards";

/**
 * One payment badge (a card scheme, a wallet, a pay-later brand or cash), the same picture wherever
 * the shop says what it accepts. Codes come from the market's own payment setup. The pictures are
 * activemerchant/payment_icons (MIT, licence beside them); cash is our own.
 */
const BADGES: Readonly<Record<string, { file: string; name: string }>> = {
  VISA: { file: "visa", name: "Visa" },
  MASTERCARD: { file: "mastercard", name: "Mastercard" },
  AMEX: { file: "amex", name: "American Express" },
  JAYWAN: { file: "jaywan", name: "Jaywan" },
  MADA: { file: "mada", name: "mada" },
  UNIONPAY: { file: "unionpay", name: "UnionPay" },
  APPLE_PAY: { file: "apple-pay", name: "Apple Pay" },
  GOOGLE_PAY: { file: "google-pay", name: "Google Pay" },
  TABBY: { file: "tabby", name: "Tabby" },
  TAMARA: { file: "tamara", name: "Tamara" },
  PAYPAL: { file: "paypal", name: "PayPal" },
};

export function PaymentBadge({
  code,
  cashLabel,
  decorative = false,
  className = "h-6",
}: {
  code: string;
  /** Cash on delivery in the page's language (the other names are brand names, the same everywhere). */
  cashLabel?: string;
  /** The text beside it already names the method. */
  decorative?: boolean;
  /** Its height; the width follows. */
  className?: string;
}) {
  const badge = code === "CASH" ? { file: "cash", name: cashLabel ?? "" } : BADGES[code];
  if (!badge) {
    // A scheme without a picture yet (OmanNet, Maestro…): its name in the same shape.
    return (
      <span
        className={`inline-grid place-items-center rounded-[3px] border border-black/10 bg-white px-1.5 text-caption leading-none font-semibold text-[var(--ink)] ${className}`}
        dir="ltr"
        aria-hidden={decorative || undefined}
      >
        {cardBrandName(code)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small local SVG, nothing to optimise
    <img
      src={`/assets/payments/badges/${badge.file}.svg`}
      alt={decorative ? "" : badge.name}
      width={38}
      height={24}
      loading="lazy"
      className={`block w-auto ${className}`}
    />
  );
}
