"use client";

import { useRef } from "react";
import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { emptyText } from "@/features/catalog/catalogChrome";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { nlPrimary, nlSecondary } from "@/styles/newsletterChrome";
import { SEARCH_WISH_LINE, useSearchWish } from "../hooks/useSearchWish";

/** While sending, the buttons wait with `aria-disabled`: `disabled` would drop the keyboard's focus. */
const waiting = "aria-disabled:cursor-wait aria-disabled:opacity-70";

/** "Tell me when you have it", under a search that found nothing (SEARCH-MKT). */
export function SearchWishBlock({ words, onHasResults }: { words: string; onHasResults: () => void }) {
  const t = useShopCopy();
  const signIn = useSignInLink();
  const lineRef = useRef<HTMLParagraphElement>(null);
  const wish = useSearchWish({ words, lineRef, onHasResults });
  if (!wish.shown) return null;

  return (
    <div className="mt-6 flex w-full max-w-[460px] flex-col items-center gap-4" data-testid="search-wish">
      <p ref={lineRef} tabIndex={-1} aria-live="polite" className={`${emptyText} mt-0! mb-0 outline-none`}>
        {t(SEARCH_WISH_LINE[wish.stage])}
      </p>
      {wish.stage === "saved" ? null : wish.stage === "consent" ? (
        <div className="flex w-full flex-wrap items-center justify-center gap-3">
          <button type="button" className={`${nlPrimary} ${waiting}`} aria-disabled={wish.busy} onClick={wish.agree}>
            {t("searchWish.yes")}
          </button>
          <button type="button" className={`${nlSecondary} ${waiting}`} aria-disabled={wish.busy} onClick={wish.decline}>
            {t("searchWish.no")}
          </button>
        </div>
      ) : wish.signedIn ? (
        <button type="button" className={`${nlPrimary} ${waiting}`} aria-disabled={wish.busy} onClick={wish.ask}>
          {t("searchWish.button")}
        </button>
      ) : (
        <LocaleLink className={nlPrimary} {...signIn}>
          {t("searchWish.button")}
        </LocaleLink>
      )}
    </div>
  );
}
