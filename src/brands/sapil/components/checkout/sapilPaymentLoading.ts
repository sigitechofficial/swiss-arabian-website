import type { PaymentFormLoadingPalette } from "@/features/checkout/components/PaymentFormLoading";

/** C120: Sapil's colours for the payment loading state (sand shimmer, Sapil's accent ring, v9 words). */
export const SAPIL_PAYMENT_LOADING: PaymentFormLoadingPalette = {
  field:
    "rounded-[8px] bg-[length:250%_100%] animate-mega-shimmer motion-reduce:animate-none bg-[linear-gradient(100deg,var(--sapil-sand)_30%,var(--sapil-card)_50%,var(--sapil-sand)_70%)]",
  spinner: "border-sapil-line border-t-sapil-accent",
  text: "text-[14px] text-sapil-ink-2",
};
