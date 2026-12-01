"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";

/** The page's locale. The currency is the market's (`useMarketCurrency`), not a page setting. */
type LocaleContextValue = {
  locale: string;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
});

export function LocaleProvider({
  children,
  locale = "en",
}: {
  children: ReactNode;
  locale?: string;
}) {
  const value = useMemo(() => ({ locale }), [locale]);
  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
