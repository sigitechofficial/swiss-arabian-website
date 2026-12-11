/**
 * Values an announcement message may name, filled from the market's own settings so the bar never
 * states a different amount than the shop charges (QA-60c: Sapil's bar promised "Free delivery over
 * AED 100" while the market had no threshold). The admin writes `{freeDeliveryThreshold}` in the
 * message (Website → Announcement bar); the amount comes from Markets → Shipping (the standard
 * method's free-delivery threshold), formatted for the page.
 */
export const ANNOUNCEMENT_TOKENS = ["freeDeliveryThreshold"] as const;

export type AnnouncementToken = (typeof ANNOUNCEMENT_TOKENS)[number];
export type AnnouncementTokenValues = Partial<Record<AnnouncementToken, string | null>>;

const TOKEN = /\{(\w+)\}/g;

/**
 * The message with its `{tokens}` filled; null when it names a value the market does not have (no
 * threshold): the message would promise something the shop doesn't offer, so it is not shown. Text in
 * braces that is not a token stays as written.
 */
export function fillAnnouncementTokens(message: string, values: AnnouncementTokenValues): string | null {
  let missing = false;
  const filled = message.replace(TOKEN, (match, name: string) => {
    if (!(ANNOUNCEMENT_TOKENS as readonly string[]).includes(name)) return match;
    const value = values[name as AnnouncementToken];
    if (!value) {
      missing = true;
      return match;
    }
    return value;
  });
  return missing ? null : filled;
}
