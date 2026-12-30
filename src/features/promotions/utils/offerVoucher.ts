import { linkSlots } from "@/lib/i18n/TextWithLinks";
import { offerButtonLabel } from "../types/offerDestination";
import { offerEndDay, type DiscoveryOffer } from "../types/discovery";
import type { OfferIcon, OfferProgress, PdpOffer } from "../types/offerVoucher";
import type { OfferSpendProgress } from "../types/spendProgress";
import type { MessageKey, Translator } from "@/lib/i18n/messages";

/** Voucher tag per offer icon (`promo.tag.*` messages). */
const TAGS: Record<OfferIcon, MessageKey> = {
  bundle: "promo.tag.bundle",
  delivery: "promo.tag.delivery",
  card: "promo.tag.card",
  star: "promo.tag.star",
  tag: "promo.tag.tag",
  gift: "promo.tag.gift",
  bank: "promo.tag.bank",
  clock: "promo.tag.clock",
  tiers: "promo.tag.tiers",
  code: "promo.tag.code",
};

function words(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff%]+/gi, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1);
}

/** The offer's rule in short ("Buy 3, 15% off") under a name that does not say it (a title typed by staff), else null (744). */
export function ruleUnderName(offer: { headline?: string; title?: unknown; short?: string }): string | null {
  const name = offer.headline || (typeof offer.title === "string" ? offer.title : "");
  const rule = offer.short?.trim() ?? "";
  return rule && rule.toLowerCase() !== name.trim().toLowerCase() ? rule : null;
}

export function sameOfferCopy(left: string, right: string) {
  const a = left.trim();
  const b = right.trim();
  if (!a || !b) return false;
  if (a.toLowerCase() === b.toLowerCase()) return true;
  const leftWords = words(a);
  const rightWords = new Set(words(b));
  if (!leftWords.length || rightWords.size === 0) return false;
  const shared = leftWords.filter((word) => rightWords.has(word)).length;
  return shared / Math.min(leftWords.length, rightWords.size) >= 0.66;
}

export function offerIcon(offer: DiscoveryOffer): OfferIcon {
  // A code the shopper types is said first, whatever it gives (tester 2026-12-13: WELCOME10 read as "Offer").
  if (offer.activationType === "COUPON") return "code";
  // A spend ladder is not pay-later: it had the clock and the "Pay later" label (tester 2026-12-13).
  if (offer.mechanic === "TIERED_SPEND") return "tiers";
  const blob = `${offer.mechanic} ${offer.badge} ${offer.publicTitle}`.toLowerCase();
  if (blob.includes("bank")) return "bank";
  if (blob.includes("point") || blob.includes("reward")) return "star";
  if (blob.includes("prepaid") || /\bcard\b/.test(blob)) return "card";
  if (blob.includes("pay later") || blob.includes("instal")) return "clock";
  if (offer.mechanic === "GWP" || blob.includes("gift")) return "gift";
  if (
    offer.mechanic === "FREE_SHIPPING" ||
    offer.mechanic === "SHIPPING_DISCOUNT" ||
    blob.includes("delivery")
  ) {
    return "delivery";
  }
  if (offer.mechanic === "SET_BUNDLE" || offer.mechanic === "BUNDLE" || blob.includes("bundle")) return "bundle";
  return "tag";
}

/**
 * The bar for one offer from the server's spend-goal progress (UAE-G448): "AED 110 to go",
 * "Offer unlocked", or the goal reached while something else the offer asks for is missing.
 */
export function spendProgressBar(
  progress: OfferSpendProgress,
  t: Translator,
  fmt: (amount: number, currencyCode: string) => string,
): OfferProgress {
  // "Unlocked" is the bag's own state: when only the bag plus this product reaches it, adding the
  // product is what unlocks it (tester 2026-12-13: a ⃃240 bag read "Offer unlocked" for ⃃250 and ⃃300).
  const projected = progress.bagState != null && progress.bagState !== "UNLOCKED";
  const label =
    progress.state === "UNLOCKED" && projected
      ? t("promo.unlocksWithThis")
      : progress.state === "UNLOCKED"
      ? t("promo.unlocked")
      : progress.state === "SPEND_MET"
        ? t("promo.spendGoalMet")
        : progress.productCounts
          ? t("promo.toGo", { amount: fmt(progress.remaining, progress.currencyCode) })
          : t("promo.toGoProductNotCounted", { amount: fmt(progress.remaining, progress.currencyCode) });
  // The bag's own part, and the part this product adds (B13-10: a full bar beside "Add this to
  // unlock it" read as done). Older servers send no bag amount: the bar is the bag plus the product.
  if (projected && progress.bagSpent != null && progress.bagSpent < progress.spent) {
    return { value: progress.bagSpent, max: progress.threshold, label, withProduct: progress.spent };
  }
  return { value: progress.spent, max: progress.threshold, label };
}

/**
 * What the offer stamp shows (UAE-G208): the largest percentage any offer gives, read from
 * the server's number, never from the wording. "Up to" only when it is the top of a range:
 * more than one percentage offer, or a spend ladder. Null when no offer is a percentage:
 * the stamp then counts the offers.
 */
export function offerStamp(offers: PdpOffer[]): { percent: string; upTo: boolean } | null {
  const rated = offers.filter(
    (offer): offer is PdpOffer & { percentOff: number } =>
      typeof offer.percentOff === "number" && offer.percentOff > 0,
  );
  if (!rated.length) return null;
  const best = rated.reduce((top, offer) => (offer.percentOff > top.percentOff ? offer : top));
  return {
    percent: String(Number(best.percentOff.toFixed(2))),
    upTo: rated.length > 1 || Boolean(best.percentIsTop),
  };
}

function percentNumber(value: string | null | undefined): number | undefined {
  const number = Number(value ?? "");
  return Number.isFinite(number) && number > 0 ? number : undefined;
}

/**
 * The voucher's second line, the other offers by name ("Other offers: 10% off and Free gift."),
 * as the translated sentence with each name left as a slot (`linkSlots`), so the page can set each
 * name in its own direction (`OtherOffersLine`): an English name inside an Arabic sentence, or the
 * other way round, never reorders the sentence (QA-79, QA-97). `names` holds the slots' text.
 */
/** The text without direction marks and isolates (U+200E/F, U+061C, U+202A-202E, U+2066-2069) and spaces. */
function visibleText(text: string): string {
  return text.replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069\s]/g, "");
}

export function voucherSubline(
  offers: PdpOffer[],
  t: Translator,
): { text: string; names: { first: string; second: string } } | null {
  // A name counts only when it has something to read: invisible direction marks alone (which
  // trim() keeps) would leave an empty slot, "Another offer: ." (UAE-G1234); such an offer is
  // counted in "and N more" instead.
  const labels = offers
    .slice(1)
    .map((offer) => offer.short?.trim())
    .filter((label): label is string => Boolean(label && visibleText(label)))
    .slice(0, 2);
  const more = Math.max(0, offers.length - 1 - labels.length);
  if (!labels.length && more === 0) return null;
  const [first = "", second = ""] = labels;
  const slots = linkSlots(["first", "second"] as const);
  const names = { first, second };
  if (labels.length === 2 && more > 0) return { text: t("promo.plusTwoMore", { ...slots, count: more }), names };
  if (labels.length === 2) return { text: t("promo.plusTwo", slots), names };
  if (labels.length === 1 && more > 0) return { text: t("promo.plusOneMore", { first: slots.first, count: more }), names };
  if (labels.length === 1) return { text: t("promo.plusOne", { first: slots.first }), names };
  return { text: t("promo.plusMore", { count: more }), names };
}

/**
 * The product page's offers, led by one the server says covers this product (gaps 2, 81).
 * The discovery list is the market's offers, not this product's: its first row can be a bundle
 * the product is not in. `productBadges` names the offer that does cover the product, so that
 * one becomes the headline; with none, the server's order stays.
 */
export function offersLedByProduct(
  offers: DiscoveryOffer[],
  productBadges: Array<{ productId: string; campaignCode: string }>,
  productId: string,
): DiscoveryOffer[] {
  const own = productBadges.find((badge) => badge.productId === productId)?.campaignCode.toUpperCase();
  if (!own) return offers;
  const index = offers.findIndex((offer) => offer.campaignCode.toUpperCase() === own);
  if (index <= 0) return offers;
  return [offers[index], ...offers.slice(0, index), ...offers.slice(index + 1)];
}

/** The language the "Ends {date}" date is written in: the page's, or English while the sentence is (B15-2). */
export function endsLineLocale(when: { locale: string; hasOwn?: (key: "promo.endsOn") => boolean }): string {
  return when.hasOwn && !when.hasOwn("promo.endsOn") ? "en" : when.locale;
}

export function mapDiscoveryOffers(
  offers: DiscoveryOffer[],
  t: Translator,
  /** The market clock and page language, for each offer's end date (UAE-G103); none, no end date. */
  when?: {
    timeZone: string;
    locale: string;
    /**
     * Whether the page's language has its own "Ends {date}". Without it the line is the English
     * sentence with the date in English too, whole ("Ends 18 December"), never an Arabic date inside
     * English (B15-2: "18 ديسمبر Ends").
     */
    hasOwn?: (key: "promo.endsOn") => boolean;
  },
  /** The server's spend-goal progress per offer (UAE-G448) and the money format; none, no bars. */
  spend?: {
    progress: OfferSpendProgress[];
    fmt: (amount: number, currencyCode: string) => string;
  },
): PdpOffer[] {
  const progressByCode = new Map(
    (spend?.progress ?? []).map((row) => [row.campaignCode.toUpperCase(), row]),
  );
  return offers.map((offer, index) => {
    const endDay = when ? offerEndDay(offer.endsAt, when.timeZone, endsLineLocale(when)) : null;
    const icon = offerIcon(offer);
    const badge = offer.badge.trim();
    const title = badge || offer.publicTitle.trim();
    const headline = offer.publicTitle.trim() && !sameOfferCopy(offer.publicTitle, title) ? offer.publicTitle.trim() : title;
    // A code offer leads with how to use it: the server's line names the code when the shop shows
    // it ("Enter code WINTER10 at checkout."), so the voucher never hides that a code is needed (UAE-G197).
    const codeLine = offer.activationType === "COUPON" ? offer.details.howToQualify.trim() : "";
    const detail =
      codeLine ||
      [offer.shortMessage, offer.details.whatYouGet || offer.benefitSummary, offer.details.howToQualify || offer.qualificationSummary]
        .map((line) => line.trim())
        .find((line) => line && !sameOfferCopy(line, title) && !sameOfferCopy(line, headline));
    // What limits the offer ("Up to 3 pieces per order get the saving, …") is never left out here (723).
    const text = [detail, ...offer.details.restrictions.map((line) => line.trim())].filter(Boolean).join(" ");
    const spendProgress = progressByCode.get(offer.campaignCode.toUpperCase());
    // The button says where it goes: an offer's own page is where its pieces are chosen (the
    // server's "Build your bundle" / "Choose your pieces"); a list is its products to shop. Never
    // "Build a set" for a plain discount (owner, 2026-12-18).
    const label = offerButtonLabel(offer.destination, offer.details.ctaLabel, t);
    const action =
      label && offer.destination.path ? { label, href: offer.destination.path } : undefined;
    return {
      id: offer.campaignCode,
      tag: t(TAGS[icon]),
      icon,
      featured: index === 0,
      short: badge || undefined,
      headline,
      title,
      text: text || undefined,
      percentOff: percentNumber(offer.percentOff),
      percentIsTop: offer.mechanic === "TIERED_SPEND",
      progress: spend && spendProgress ? spendProgressBar(spendProgress, t, spend.fmt) : undefined,
      action,
      ...(endDay ? { ends: t("promo.endsOn", { date: endDay }) } : {}),
    };
  });
}
