"use client";

import { fldCheck } from "@/styles/checkoutChrome";
import type { CheckoutMarketing, CheckoutMarketingChannel } from "../../types/checkout";

/**
 * The marketing boxes under the contact fields (admin: Settings → Checkout). Worded by the backend in
 * the shopper's language, so the words kept as proof are the ones read here. Never ticked beforehand.
 */
export function CheckoutMarketingBoxes({
  boxes,
  ticked,
  onChange,
}: {
  boxes: CheckoutMarketing["boxes"];
  ticked: readonly CheckoutMarketingChannel[];
  onChange: (channel: CheckoutMarketingChannel, ticked: boolean) => void;
}) {
  return boxes.map((box) => (
    <label key={box.channel} className={`${fldCheck} col-span-full`}>
      <input
        type="checkbox"
        name={`marketing-${box.channel.toLowerCase()}`}
        checked={ticked.includes(box.channel)}
        onChange={(event) => onChange(box.channel, event.target.checked)}
      />
      <span>{box.text}</span>
    </label>
  ));
}
