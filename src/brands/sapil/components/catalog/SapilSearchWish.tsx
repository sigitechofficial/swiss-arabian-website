"use client";

import { useRef } from "react";
import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { SEARCH_WISH_LINE, useSearchWish } from "@/features/search/hooks/useSearchWish";
import { useShopTranslator } from "@/lib/i18n/ShopLocaleProvider";
import { Button } from "../../ui";
import { SapilLocaleLink } from "../product/SapilLocaleLink";

/** While sending, the buttons wait with `aria-disabled`: `disabled` would drop the keyboard's focus. */
const waiting = "aria-disabled:cursor-wait aria-disabled:opacity-50";

/** "Tell me when you have it", under a search that found nothing (SEARCH-MKT). Shop copy has every language. */
export function SapilSearchWish({ words, onHasResults }: { words: string; onHasResults: () => void }) {
  const shop = useShopTranslator();
  const signIn = useSignInLink();
  const lineRef = useRef<HTMLParagraphElement>(null);
  const wish = useSearchWish({ words, lineRef, onHasResults });
  if (!wish.shown) return null;

  return (
    <div className="mt-[22px] flex w-full max-w-[460px] flex-col items-center gap-[12px]" data-testid="search-wish">
      <p ref={lineRef} tabIndex={-1} aria-live="polite" className="m-0 text-[14px] leading-[1.6] text-sapil-ink-2 outline-none">
        {shop(SEARCH_WISH_LINE[wish.stage])}
      </p>
      {wish.stage === "saved" ? null : wish.stage === "consent" ? (
        <div className="flex flex-wrap items-center justify-center gap-[12px]">
          <Button className={waiting} aria-disabled={wish.busy} onClick={wish.agree}>
            {shop("searchWish.yes")}
          </Button>
          <Button variant="line" className={waiting} aria-disabled={wish.busy} onClick={wish.decline}>
            {shop("searchWish.no")}
          </Button>
        </div>
      ) : wish.signedIn ? (
        <Button className={waiting} aria-disabled={wish.busy} onClick={wish.ask}>
          {shop("searchWish.button")}
        </Button>
      ) : (
        <Button LinkComponent={SapilLocaleLink} {...signIn}>
          {shop("searchWish.button")}
        </Button>
      )}
    </div>
  );
}
