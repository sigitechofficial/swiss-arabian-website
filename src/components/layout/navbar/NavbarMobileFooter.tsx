"use client";

import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { configuredLanguageOptions } from "@/features/markets/utils/marketLanguageOptions";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useLocaleConfig } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AccountIcon, HeartIcon } from "./NavbarIcons";
import type { NavbarChrome } from "./useNavbarChrome";

const row =
  "flex min-h-11 w-full items-center gap-3 border-0 border-b border-[var(--line)] bg-transparent py-2 text-start font-[family-name:var(--font-sans)] text-body-lg text-[var(--ink)] no-underline hover:text-copper [&_svg]:size-5 [&_svg]:shrink-0";
const selectRow =
  "flex min-h-11 items-center justify-between gap-3 border-0 border-b border-[var(--line)] py-2 font-[family-name:var(--font-sans)] text-body-lg text-[var(--ink)]";
const select =
  "min-h-11 max-w-[60%] cursor-pointer rounded-md border border-[var(--line)] bg-white px-3 text-body text-[var(--ink)]";

/**
 * The phone menu's own account, wishlist, order tracking, market and language rows (C85). On
 * phones these were only in the header's small icons and the 15-18 px high top bar.
 */
export function NavbarMobileFooter({ chrome }: { chrome: NavbarChrome }) {
  const t = useShopCopy();
  const signIn = useSignInLink();
  const localeConfig = useLocaleConfig();
  const close = () => chrome.setMobileOpen(false);
  const languages = chrome.languageOptions.length
    ? chrome.languageOptions
    : configuredLanguageOptions(localeConfig);

  return (
    <div className="mt-4 flex flex-col" data-mobile-nav-footer>
      {chrome.isAuthenticated ? (
        <LocaleLink className={row} href="/account" onClick={close}>
          <AccountIcon signedIn />
          {t("pages.title.account")}
        </LocaleLink>
      ) : (
        <LocaleLink
          className={row}
          href={signIn.href}
          onClick={(event) => {
            signIn.onClick(event);
            close();
          }}
        >
          <AccountIcon />
          {t("auth.signIn")}
        </LocaleLink>
      )}
      <LocaleLink className={row} href="/account/wishlist" onClick={close}>
        <HeartIcon />
        {t("account.tab.wishlist")}
      </LocaleLink>
      <LocaleLink className={row} href="/track" onClick={close}>
        {t("track.title")}
      </LocaleLink>
      {/* The market's contact page: WhatsApp, call, email and its own page (UAE-G832). */}
      <LocaleLink className={row} href="/contact" onClick={close}>
        {t("nav.help")}
      </LocaleLink>
      {chrome.regionOptions.length > 0 ? (
        <label className={selectRow}>
          <span>{t("shipTo")}</span>
          <select
            className={select}
            value={chrome.regionId}
            onChange={(event) => chrome.setMarketId(event.target.value)}
          >
            {chrome.regionOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {languages.length > 1 ? (
        <label className={selectRow}>
          <span>{t("language")}</span>
          <select
            className={select}
            value={chrome.languageId}
            onChange={(event) => chrome.setLanguageId(event.target.value)}
          >
            {languages.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}
