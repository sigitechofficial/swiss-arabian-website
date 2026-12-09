"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { NavbarBrand } from "./navbar/NavbarBrand";

/**
 * The checkout's own header (C115): back to the bag, the logo, and a secure-checkout note. The
 * shop header (menu, search, account, wishlist, bag) took a phone's first 90 px and led shoppers
 * out of checkout.
 */
export function CheckoutHeader() {
  const t = useShopCopy();
  return (
    <header className="sticky top-0 z-[100] border-b border-[var(--line,#d9ccb4)] bg-[var(--cream,#faf6ee)]">
      <div className="mx-auto grid h-16 w-full max-w-[var(--chrome-content-max,1200px)] grid-cols-[1fr_auto_1fr] items-center gap-3 px-[var(--chrome-edge,1rem)] max-[767px]:h-14">
        <LocaleLink
          className="inline-flex min-h-11 items-center gap-1.5 justify-self-start text-[0.85rem] text-[var(--ink-2)] no-underline hover:text-copper"
          href="/cart"
        >
          <svg className="size-4 rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {t("checkout.header.backToBag")}
        </LocaleLink>
        <div className="flex justify-center [&_a]:m-0">
          <NavbarBrand centered />
        </div>
        <p className="m-0 inline-flex items-center gap-1.5 justify-self-end text-[0.8rem] text-[var(--ink-2)]">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M5.5 7V5a2.5 2.5 0 015 0v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <span className="max-[767px]:hidden">{t("checkout.header.secure")}</span>
          <span className="min-[768px]:hidden">{t("checkout.header.secureShort")}</span>
        </p>
      </div>
    </header>
  );
}
