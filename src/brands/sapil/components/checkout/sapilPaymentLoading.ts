import type { PaymentFormLoadingPalette } from "@/features/checkout/components/PaymentFormLoading";

/** C120: Sapil's colours for the payment loading state (sand shimmer, Sapil's accent ring, v9 words). */
export const SAPIL_PAYMENT_LOADING: PaymentFormLoadingPalette = {
  field:
    "loading-shape rounded-[8px]",
  spinner: "border-sapil-line border-t-sapil-accent",
  text: "text-[14px] text-sapil-ink-2",
};
