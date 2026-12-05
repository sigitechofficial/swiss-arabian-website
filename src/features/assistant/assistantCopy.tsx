"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  matchLocale,
  sameLanguage,
  type ShopLocale,
} from "@/lib/i18n/locales";
import {
  createTranslator,
  englishTranslator,
  loadMessages,
  type Translator,
} from "@/lib/i18n/messages";
import { useShopTranslator } from "@/lib/i18n/ShopLocaleProvider";

/**
 * The chat window's own wording ("More below", "AI advisor…", buttons, forms) follows the language the
 * chat is held in, not the page's (UAE-G170): an Arabic chat on the English site shows Arabic chrome.
 *
 * - Before any answer, the chat's language is the page's.
 * - After an answer, it is the answer's language (`lang` of the chat response).
 * - A chat language the website has no wording file for (Roman Urdu "ur", or a language Claude
 *   translated into) shows English, the reference wording every file falls back to.
 *
 * Only words change: the layout keeps the page's direction, so the window does not flip sides in the
 * middle of a conversation. Messages carry `dir="auto"`.
 */
export function chatWordingLocale(
  chatLang: string | null | undefined,
  pageLocale: ShopLocale,
): ShopLocale {
  if (!chatLang || sameLanguage(chatLang, pageLocale)) return pageLocale;
  return matchLocale(chatLang) ?? DEFAULT_LOCALE;
}

/** A translator for the chat's language: the page's until another language's wording has loaded. */
export function useChatTranslator(
  chatLang: string | null | undefined,
  pageLocale: ShopLocale,
): Translator {
  const page = useShopTranslator();
  const wording = chatWordingLocale(chatLang, pageLocale);
  const [loaded, setLoaded] = useState<{
    locale: ShopLocale;
    t: Translator;
  } | null>(null);
  useEffect(() => {
    if (wording === pageLocale || wording === "en") return;
    let current = true;
    void loadMessages(wording).then((messages) => {
      if (current)
        setLoaded({ locale: wording, t: createTranslator(wording, messages) });
    });
    return () => {
      current = false;
    };
  }, [wording, pageLocale]);
  if (wording === pageLocale) return page;
  if (wording === "en") return englishTranslator;
  return loaded?.locale === wording ? loaded.t : page;
}

const AssistantCopyContext = createContext<Translator | null>(null);

/** Gives the chat window's parts the chat's translator. */
export function AssistantCopyProvider({
  translator,
  children,
}: {
  translator: Translator;
  children: ReactNode;
}) {
  return (
    <AssistantCopyContext.Provider value={translator}>
      {children}
    </AssistantCopyContext.Provider>
  );
}

/** `copy(key, values?)` in the chat's language inside the chat window; the page's elsewhere. */
export function useAssistantCopy(): Translator {
  const page = useShopTranslator();
  return useContext(AssistantCopyContext) ?? page;
}
