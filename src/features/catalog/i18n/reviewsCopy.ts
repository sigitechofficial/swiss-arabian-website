"use client";

import { useMemo } from "react";
import { useBrandName } from "@/lib/storefront/StorefrontHostProvider";
import { useShopLocale, useShopTranslator } from "@/lib/i18n/ShopLocaleProvider";
import type { ShopLocale } from "@/lib/i18n/locales";
import type { MessageKey, Translator } from "@/lib/i18n/messages";

/**
 * Wording of the reviews section, the write-a-review panel and the review link
 * page from the email. The text lives in `src/messages/<locale>.json` under
 * `reviews.*` (a new language only needs its message file); this keeps the
 * shape the views use (plain strings and small formatters).
 */
function reviewsWording(t: Translator, brand: string) {
  const r = (key: string, values?: Record<string, string | number>) =>
    t(`reviews.${key}` as MessageKey, values);
  return {
    eyebrow: r("eyebrow"),
    none: r("none"),
    writeFirst: r("writeFirst"),
    write: r("write"),
    overall: r("overall"),
    count: (n: number) => r("count", { count: n }),
    fromVerified: (n: number) => r("fromVerified", { count: n }),
    // "1 star: 1 review", "5 stars: 2 reviews" (each part pluralised on its own).
    barLabel: (stars: number, n: number) =>
      r("barLabel", { stars: r("stars", { count: stars }), reviews: r("count", { count: n }) }),
    verifiedNote: r("verifiedNote"),
    honestNote: r("honestNote"),
    filter: r("filter"),
    all: (n: number) => r("all", { count: n }),
    verified: (n: number) => r("verified", { count: n }),
    removeStars: (n: number) => r("removeStars", { count: n }),
    sort: r("sort"),
    sorts: {
      useful: r("sorts.useful"),
      newest: r("sorts.newest"),
      rating_high: r("sorts.rating_high"),
      rating_low: r("sorts.rating_low"),
    },
    replied: r("replied", { brand }),
    readMore: r("readMore"),
    translated: r("translated"),
    showOriginal: r("showOriginal"),
    showTranslation: r("showTranslation"),
    photoOf: (i: number, n: number) => r("photoOf", { index: i, count: n }),
    morePhotos: (n: number) => r("morePhotos", { count: n }),
    openPhotos: (n: number) => r("openPhotos", { count: n }),
    noMatch: r("noMatch"),
    loading: r("loading"),
    showing: (a: number, b: number) => r("showing", { shown: a, count: b }),
    viewMore: r("viewMore"),
    customer: r("customer"),
    verifiedBuyer: r("verifiedBuyer"),
    rated: (n: number) => r("rated", { count: n }),
    reviewOf: (title: string) => r("reviewOf", { title }),
    close: r("close"),
    helpful: r("helpful"),
    report: r("report"),
    reported: r("reported"),
    reportAsk: r("reportAsk"),
    yes: r("yes"),
    no: r("no"),
    reportThanks: r("reportThanks"),
    actionFailed: r("actionFailed"),
    ratings: ["", r("ratings.1"), r("ratings.2"), r("ratings.3"), r("ratings.4"), r("ratings.5")],
    yourRating: r("yourRating"),
    starsOf: (n: number, label: string) => r("starsOf", { count: n, label }),
    titleOptional: r("titleOptional"),
    titleExample: r("titleExample"),
    yourReview: r("yourReview"),
    bodyHint: r("bodyHint"),
    minChars: r("minChars"),
    shownAs: r("shownAs"),
    nameHint: r("nameHint"),
    honest: r("honest"),
    posting: r("posting"),
    post: r("post"),
    panelNote: r("panelNote"),
    live: r("live"),
    pending: r("pending"),
    already: r("already"),
    notBought: r("notBought"),
    // Review link page (from the email)
    order: (n: string) => r("order", { number: n }),
    thanks: (name: string) => r("thanks", { name }),
    rateIntro: r("rateIntro"),
    thanksLive: r("thanksLive"),
    thanksPending: r("thanksPending"),
    doneLive: r("doneLive"),
    donePending: r("donePending"),
    shownAsName: r("shownAsName"),
    linkUntil: (d: string) => r("linkUntil", { date: d }),
    stopEmails: r("stopEmails"),
    unsubscribing: r("unsubscribing"),
    unsubscribed: r("unsubscribed"),
    unsubscribeFailed: r("unsubscribeFailed"),
    expired: r("expired"),
    notFound: r("notFound"),
    failed: r("failed"),
    goShop: r("goShop"),
    thanksOrder: r("thanksOrder"),
    noEmailsShort: r("noEmailsShort"),
    chooseRating: r("chooseRating"),
    errors: {
      rating: r("chooseRating"),
      body: r("err.body"),
      name: r("err.name"),
      honest: r("err.honest"),
    },
    postFailed: r("postFailed"),
    alreadyShort: r("alreadyShort"),
    ratingFor: (name: string) => r("ratingFor", { name }),
    bodyOptional: r("bodyOptional"),
  };
}

export type ReviewsCopy = ReturnType<typeof reviewsWording>;

/** Reviews wording for the page's language (the `[locale]` route). */
export function useReviewsCopy(): ReviewsCopy & { locale: ShopLocale } {
  const locale = useShopLocale();
  const t = useShopTranslator();
  const brand = useBrandName();
  return useMemo(
    () => ({ ...reviewsWording(t, brand), locale }),
    [t, locale, brand],
  );
}
