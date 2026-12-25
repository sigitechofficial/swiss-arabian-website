"use client";

import { useState } from "react";
import { otherLanguageAttrs } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";

type Words = { title?: string | null; body?: string | null; language?: string | null };

/** `lang` and direction of a review's words; a language nobody is sure of follows its own letters. */
function wordsAttrs(language: string | null | undefined, pageLocale: string) {
  return language ? otherLanguageAttrs(language, pageLocale) : { dir: "auto" as const };
}

/**
 * The words a review shows, for every brand and place: its approved translation in the page's
 * language first, with the original one press away; without one, the original.
 */
export function useReviewText(original: Words, translation: Words | null | undefined) {
  const locale = useShopLocale();
  const [showOriginal, setShowOriginal] = useState(false);
  const shown = translation && !showOriginal ? translation : original;
  return {
    title: shown.title ?? null,
    body: shown.body ?? null,
    attrs: wordsAttrs(shown.language, locale),
    hasTranslation: Boolean(translation),
    showOriginal,
    toggle: () => setShowOriginal((on) => !on),
  };
}

export type ReviewText = ReturnType<typeof useReviewText>;
