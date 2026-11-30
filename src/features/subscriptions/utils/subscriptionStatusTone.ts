/**
 * The colours of a subscription's status badge, one per state, shared by the subscriptions list and
 * the subscription page: active green, paused amber, cancelled red, a sign-up not paid yet neutral.
 */
export type SubscriptionStatusTone = {
  /** Badge background (the list card puts the badge on a photo, so it keeps its own white). */
  chip: string;
  text: string;
  dot: string;
};

const TONES: Record<string, SubscriptionStatusTone> = {
  ACTIVE: { chip: "bg-[#E3F1E6]", text: "text-[#1F5B30]", dot: "bg-[#2E7D45]" },
  PAUSED: { chip: "bg-[#FBF0DC]", text: "text-[#7A4B0B]", dot: "bg-[#C98A1E]" },
  CANCELLED: { chip: "bg-[#FBE7E3]", text: "text-[#A2281A]", dot: "bg-[#C8372D]" },
  PENDING_ACTIVATION: { chip: "bg-[#F3EEE6]", text: "text-[#7A4B0B]", dot: "bg-[#C98A1E]" },
};

const NEUTRAL: SubscriptionStatusTone = { chip: "bg-[#F3EEE6]", text: "text-[#5A463C]", dot: "bg-[#8E4636]" };

export function subscriptionStatusTone(status: string): SubscriptionStatusTone {
  return TONES[status] ?? NEUTRAL;
}
