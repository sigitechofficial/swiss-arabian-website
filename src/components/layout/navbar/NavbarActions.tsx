"use client";

import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { SessionSwitch } from "@/features/auth/components/SessionSwitch";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { bagCount, bagCountInButton, iconBtn, navActions, navUtils, navUtilsSearch, visuallyHidden } from "@/styles/siteChrome";
import { AccountIcon, BagIcon, SearchIcon } from "./NavbarIcons";
import type { NavbarChrome } from "./useNavbarChrome";

export function NavbarActions({
  chrome,
  hideSearch = false,
}: {
  chrome: NavbarChrome;
  hideSearch?: boolean;
}) {
  const t = useShopCopy();
  // Signed out: sign in and come back to this page (a subscription plan, a product…).
  const signIn = useSignInLink();
  return (
    <div className={navActions} data-nav-actions>
      {/* Signed in or not from the first paint: no "Sign in" flash for a signed-in shopper. */}
      <SessionSwitch
        view={chrome.session}
        signedIn={
          <LocaleLink className={iconBtn} data-icon-btn href="/account" aria-label={t("nav.accountSignedIn")}>
            <AccountIcon signedIn />
          </LocaleLink>
        }
        signedOut={
          <LocaleLink className={iconBtn} data-icon-btn {...signIn} aria-label={t("auth.signIn")}>
            <AccountIcon />
          </LocaleLink>
        }
      />
      <div className={navUtils}>
        {hideSearch ? null : (
          <button
            className={`${iconBtn} ${navUtilsSearch}`}
            data-icon-btn
            data-nav-utils-search
            type="button"
            aria-label={t("nav.search")}
            aria-expanded={chrome.searchOpen}
            aria-controls="ai-search"
            onClick={() => chrome.setSearchOpen(true)}
          >
            <SearchIcon />
          </button>
        )}
        <button
          className={iconBtn}
          data-icon-btn
          type="button"
          aria-label={t("nav.bag")}
          aria-haspopup="dialog"
          onClick={() => chrome.setCartOpen(true)}
        >
          <BagIcon />
          <span className={`${bagCount} ${bagCountInButton}`} hidden={chrome.itemCount < 1} aria-hidden={chrome.itemCount < 1}>
            {chrome.itemCount}
          </span>
          <span className={visuallyHidden}>{t("nav.bagCount", { count: chrome.itemCount })}</span>
        </button>
      </div>
    </div>
  );
}
