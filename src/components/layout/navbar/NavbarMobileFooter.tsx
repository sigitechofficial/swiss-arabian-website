"use client";

import { configuredLanguageOptions } from "@/features/markets/utils/marketLanguageOptions";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useLocaleConfig } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { policyLinkList } from "@/features/site-pages/policyLinks";
import { MarketFlag } from "@/features/markets/components/MarketFlag";
import { HeartIcon } from "./NavbarIcons";

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.6" />
      <circle cx="17.5" cy="17.5" r="1.6" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 5h16v11H9l-5 4z" />
    </svg>
  );
}
import type { NavbarChrome } from "./useNavbarChrome";

const row =
  "flex min-h-12 w-full items-center justify-between gap-3 border-0 border-b border-[var(--line)] bg-transparent py-2 text-start font-[family-name:var(--font-sans)] text-body text-[var(--ink)] no-underline hover:text-copper [&_svg]:size-[18px] [&_svg]:shrink-0";
const selectRow =
  "flex min-h-11 items-center justify-between gap-3 border-0 border-b border-[var(--line)] py-2 font-[family-name:var(--font-sans)] text-body text-[var(--ink)] last:border-b-0";
const select =
  "min-h-11 max-w-[60%] cursor-pointer rounded-md border border-[var(--line)] bg-white px-3 text-body text-[var(--ink)]";

/**
 * The phone menu's own account, wishlist, order tracking, market and language rows (C85). On
 * phones these were only in the header's small icons and the 15-18 px high top bar.
 */
export function NavbarMobileFooter({ chrome }: { chrome: NavbarChrome }) {
  const t = useShopCopy();
  const localeConfig = useLocaleConfig();
  const close = () => chrome.setMobileOpen(false);
  const policies = policyLinkList(usePolicyLinks(), ["SHIPPING", "REFUND", "EXCHANGE"]);
  const languages = chrome.languageOptions.length
    ? chrome.languageOptions
    : configuredLanguageOptions(localeConfig);

  const region = chrome.regionOptions.find((option) => option.id === chrome.regionId);
  return (
    // Wishlist, help and the shop's settings in a quiet block at the end of the menu, each with its
    // icon at the row's end (the owner, 2026-12-11).
    // The account is at the top of the menu (NavbarMobile).
    <div
      className="-mx-[clamp(1.25rem,4vw,2rem)] -mb-[max(1.5rem,env(safe-area-inset-bottom,0px))] mt-auto flex flex-col bg-[var(--cream-2)] px-[clamp(1.25rem,4vw,2rem)] pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]"
      data-mobile-nav-footer
    >
      <LocaleLink className={row} href="/account/wishlist" onClick={close}>
        <span>{t("account.tab.wishlist")}</span>
        <HeartIcon />
      </LocaleLink>
      <LocaleLink className={row} href="/track" onClick={close}>
        <span>{t("track.title")}</span>
        <TruckIcon />
      </LocaleLink>
      {/* Help & info (UAE-G848): the market's contact page (WhatsApp, call, email, UAE-G832) and the
          policy pages this market publishes. */}
      <LocaleLink className={row} href="/contact" onClick={close}>
        <span>{t("nav.help")}</span>
        <ChatIcon />
      </LocaleLink>
      {policies.map((link) => (
        <LocaleLink key={link.type} className={row} href={link.href} onClick={close}>
          <span>{t(link.label)}</span>
        </LocaleLink>
      ))}
      {chrome.regionOptions.length > 0 ? (
        <label className={selectRow}>
          <span className="inline-flex items-center gap-2">
            {region ? (
              <MarketFlag
                market={{ countryCode: region.countryCode, manyCountries: region.manyCountries }}
                width={20}
                height={14}
                className="h-3.5 w-5 rounded-[2px] object-cover"
                eager
              />
            ) : null}
            {t("shipTo")}
          </span>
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
