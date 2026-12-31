import type { BagLineNoticesLook } from "@/features/cart/components/BagLineNotices";

/** Sapil's dress for the notices about single bag lines (left out, or lowered to what is left). */
export const SAPIL_BAG_NOTICES: BagLineNoticesLook = {
  box: "rounded-[20px] bg-sapil-white border border-sapil-line-2 py-[14px] px-[20px] max-900:px-[16px]",
  title: "m-0 text-[15px] font-[500] text-sapil-ink",
  text: "m-0 text-[13px] leading-[1.5] text-sapil-ink-2",
  picture: "rounded-[12px] bg-sapil-sand",
  name: "m-0 text-[14px] font-[500] text-sapil-ink",
  reason: "m-0 mt-[2px] text-[12px] text-sapil-sale",
  action:
    "cursor-pointer border-0 bg-transparent p-[8px] text-[13px] text-sapil-ink underline underline-offset-2 disabled:cursor-wait disabled:opacity-50",
};

/** At checkout: the corners and the inset of the checkout's own cards. */
export const SAPIL_CHECKOUT_NOTICES: BagLineNoticesLook = {
  ...SAPIL_BAG_NOTICES,
  box: "rounded-[8px] bg-sapil-white border border-sapil-line-2 py-[14px] px-[16px]",
};
