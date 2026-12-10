"use client";

import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { configuredLanguageOptions } from "@/features/markets/utils/marketLanguageOptions";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useLocaleConfig } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { policyLinkList } from "@/features/site-pages/policyLinks";
import { AccountIcon, HeartIcon } from "./NavbarIcons";
import type { NavbarChrome } from "./useNavbarChrome";

const row =
  "flex min-h-11 w-full items-center gap-3 border-0 border-b border-[var(--line)] bg-transparent py-2 text-start font-[family-name:var(--font-sans)] text-body-lg text-[var(--ink)] no-underline hover:text-copper [&_svg]:size-5 [&_svg]:shrink-0";
const groupHeading =
  "m-0 pb-1 text-caption font-semibold tracking-[0.12em] text-[var(--ink-2)] uppercase";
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
  const policies = policyLinkList(usePolicyLinks(), ["SHIPPING", "REFUND", "EXCHANGE"]);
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
      {/* Help & info (UAE-G848): tracking, the market's contact page (WhatsApp, call, email,
          UAE-G832) and the policy pages this market publishes. */}
      <section aria-labelledby="mobile-nav-help" className="mt-5 flex flex-col">
        <h3 id="mobile-nav-help" className={groupHeading}>
          {t("nav.helpInfo")}
        </h3>
        <LocaleLink className={row} href="/track" onClick={close}>
          {t("track.title")}
        </LocaleLink>
        <LocaleLink className={row} href="/contact" onClick={close}>
          {t("nav.help")}
        </LocaleLink>
        {policies.map((link) => (
          <LocaleLink key={link.type} className={row} href={link.href} onClick={close}>
            {t(link.label)}
          </LocaleLink>
        ))}
      </section>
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
