import type { CheckoutMarketingBox, CheckoutMarketingChannel } from "../types/checkout";

/** The ticks to send: only for boxes this checkout shows. */
export function marketingChoice(
  boxes: readonly CheckoutMarketingBox[],
  ticked: readonly CheckoutMarketingChannel[] | undefined,
): CheckoutMarketingChannel[] {
  return boxes.map((box) => box.channel).filter((channel) => ticked?.includes(channel));
}

/**
 * Whether the order may go ahead although the ticks could not be saved. Losing an optional tick is no
 * reason to lose the order. A removed tick is: the server may still keep it (`kept`, or `sent` from
 * this page) and would count it as consent.
 */
export function canOrderWithoutSavingTicks(
  boxes: readonly CheckoutMarketingBox[],
  choice: readonly CheckoutMarketingChannel[],
  sent: ReadonlySet<CheckoutMarketingChannel>,
): boolean {
  return boxes.every((box) => choice.includes(box.channel) || (!box.kept && !sent.has(box.channel)));
}
