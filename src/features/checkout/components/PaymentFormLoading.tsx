/**
 * C120 (owner, 2026-12-14): while a payment form loads, the shopper sees that something is
 * happening and where: a spinner beside the words, and the shape of what is coming in its place
 * (the card fields, or the wallet's button), so nothing jumps when it arrives. Shared by both
 * brands' checkouts (each its own colours) for every payment surface: the card form (Stripe,
 * Paymob), Apple Pay / Google Pay (Stripe), and the wait while the payment is prepared.
 *
 * Announced once to screen readers (a polite status); without motion when the shopper asks for
 * less of it (the shapes stay, still).
 */
export type PaymentFormLoadingKind = "card" | "apple_pay" | "google_pay";

export type PaymentFormLoadingPalette = "swiss-arabian" | "sapil";

const SHIMMER = "bg-[length:250%_100%] animate-mega-shimmer motion-reduce:animate-none";

const PALETTES: Record<
  PaymentFormLoadingPalette,
  { field: string; spinner: string; text: string }
> = {
  "swiss-arabian": {
    field: `${SHIMMER} rounded-[8px] bg-[linear-gradient(100deg,var(--cream-2)_30%,var(--cream)_50%,var(--cream-2)_70%)]`,
    spinner: "border-[var(--cream-2)] border-t-copper",
    text: "text-label text-[var(--ink-2,#5b5148)]",
  },
  sapil: {
    field: `${SHIMMER} rounded-[8px] bg-[linear-gradient(100deg,var(--sapil-sand)_30%,var(--sapil-card)_50%,var(--sapil-sand)_70%)]`,
    spinner: "border-sapil-line border-t-sapil-accent",
    text: "text-[14px] text-sapil-ink-2",
  },
};

/** The wallets' own button colours, the same in both brands (Apple's black, Google's white). */
const WALLET_BUTTON: Record<"apple_pay" | "google_pay", string> = {
  apple_pay: `${SHIMMER} rounded-[8px] bg-[linear-gradient(100deg,#1d1d1f_30%,#3a3a3c_50%,#1d1d1f_70%)]`,
  google_pay: `${SHIMMER} rounded-[8px] border border-[#dadce0] bg-[linear-gradient(100deg,#ffffff_30%,#f1f3f4_50%,#ffffff_70%)]`,
};

export function PaymentFormLoading({
  kind,
  label,
  palette = "swiss-arabian",
  buttonHeight = 48,
}: {
  kind: PaymentFormLoadingKind;
  /** What is loading, in the shopper's language ("Loading secure card form…"). */
  label: string;
  palette?: PaymentFormLoadingPalette;
  /** The wallet button's height in this brand (the shape matches the button that replaces it). */
  buttonHeight?: number;
}) {
  const colours = PALETTES[palette];
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-2" data-payment-loading={kind}>
      <span className={`flex items-center gap-2 ${colours.text}`}>
        <PaymentLoadingSpinner palette={palette} />
        <span>{label}</span>
      </span>
      {kind === "card" ? (
        <span aria-hidden="true" className="flex flex-col gap-2">
          <span className={`block h-[3rem] ${colours.field}`} />
          <span className="grid grid-cols-2 gap-2">
            <span className={`block h-[3rem] ${colours.field}`} />
            <span className={`block h-[3rem] ${colours.field}`} />
          </span>
          <span className={`block h-[3rem] ${colours.field}`} />
        </span>
      ) : (
        <span aria-hidden="true" className={`block w-full ${WALLET_BUTTON[kind]}`} style={{ height: buttonHeight }} />
      )}
    </div>
  );
}

/** The small turning ring used beside payment loading words (still when less motion is asked for). */
export function PaymentLoadingSpinner({
  palette = "swiss-arabian",
  size = "small",
}: {
  palette?: PaymentFormLoadingPalette;
  /** `large` for a whole-panel wait (the payment being confirmed). */
  size?: "small" | "large";
}) {
  const box = size === "large" ? "size-7 border-[3px]" : "size-4 border-2";
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full motion-safe:animate-spin ${box} ${PALETTES[palette].spinner}`}
    />
  );
}

/** C120: the list of payment methods while it loads: the words with a spinner, and three rows' shape. */
export function PaymentOptionsLoading({
  label,
  palette = "swiss-arabian",
  announce = true,
}: {
  label: string;
  palette?: PaymentFormLoadingPalette;
  /** False inside a box that already announces its content (no status inside a status). */
  announce?: boolean;
}) {
  const colours = PALETTES[palette];
  const status = announce ? ({ role: "status", "aria-live": "polite" } as const) : {};
  return (
    <div {...status} aria-busy="true" className="flex flex-col gap-2" data-payment-loading="options">
      <span className={`flex items-center gap-2 ${colours.text}`}>
        <PaymentLoadingSpinner palette={palette} />
        <span>{label}</span>
      </span>
      <span aria-hidden="true" className="flex flex-col gap-2">
        <span className={`block h-14 ${colours.field}`} />
        <span className={`block h-14 ${colours.field}`} />
        <span className={`block h-14 ${colours.field}`} />
      </span>
    </div>
  );
}
