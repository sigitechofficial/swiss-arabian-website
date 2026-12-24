"use client";

import { createContext, useContext, type ReactNode } from "react";
import { otherLanguageAttrs } from "./locales";
import { titleWords } from "./wordCase";

type ContentLanguageAttrs = ReturnType<typeof otherLanguageAttrs>;

const ContentLanguageContext = createContext<ContentLanguageAttrs>({});

/**
 * Content written in another language than the page's (the CMS's fallback language, B18-1). The block
 * keeps the page's own language and direction, so the shop's labels, prices and buttons inside it stay
 * in the page language; each piece of the content's own text spreads `useContentLang()` and reads in
 * its own language and direction. Outside a fallback block every element gets nothing.
 */
export function ContentLanguageProvider({
  contentLocale,
  pageLocale,
  children,
}: {
  contentLocale: string | null | undefined;
  pageLocale: string | null | undefined;
  children: ReactNode;
}) {
  return (
    <ContentLanguageContext.Provider value={otherLanguageAttrs(contentLocale, pageLocale)}>
      {children}
    </ContentLanguageContext.Provider>
  );
}

/** `{ lang, dir }` for an element showing the content's own text inside a fallback block; else `{}`. */
export function useContentLang(): ContentLanguageAttrs {
  return useContext(ContentLanguageContext);
}

/**
 * The content's own text where only a piece of an element is (a label beside the shop's own words, a
 * value handed to a shared heading): inside a fallback block it gets its own language and direction.
 */
export function ContentText({ children }: { children: ReactNode }) {
  const attrs = useContentLang();
  if (!("lang" in attrs)) return <>{children}</>;
  return <span {...attrs}>{children}</span>;
}

/**
 * The CMS's own value marked as content (see `ContentText`), else the shop's own default unmarked:
 * `{contentOr(heading, t("landing.reviews.heading"))}`. A blank value counts as none;
 * one typed all in capitals reads with only its words' first letters in capitals (`titleWords`).
 */
export function contentOr(value: ReactNode, fallback: ReactNode): ReactNode {
  const given = typeof value === "string" ? value.trim() !== "" : value != null && value !== false;
  return given ? <ContentText>{typeof value === "string" ? titleWords(value) : value}</ContentText> : fallback;
}
