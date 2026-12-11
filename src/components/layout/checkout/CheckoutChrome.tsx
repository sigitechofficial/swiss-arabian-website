"use client";

import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { policyLinkList } from "@/features/site-pages/policyLinks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { NavbarBrand } from "../navbar/NavbarBrand";

const bar = "mx-auto flex w-full max-w-[var(--chrome-content-max,1200px)] items-center px-[var(--chrome-edge,1rem)]";

/** Back to the bag, the logo, and a reassurance that the page is secure. */
export function CheckoutHeader() {
  const t = useShopCopy();
  return (
    <header className="border-b border-[var(--line)] bg-[var(--cream)]">
      <div className={`${bar} relative min-h-14 justify-between gap-3 py-2 [&_[data-brand]_img]:h-9 [&_[data-brand]_img]:w-auto`}>
        {/* "Back" on screen; its full name for screen readers (QA-53, the owner: "this could
            simply have been back"). */}
        <LocaleLink
          href="/cart"
          aria-label={t("checkout.frame.backToBag")}
          className="inline-flex min-h-11 items-center gap-1.5 text-label font-medium text-[var(--ink)] no-underline hover:text-[var(--copper)]"
        >
          <svg viewBox="0 0 20 20" className="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M12.5 4.5 7 10l5.5 5.5" />
          </svg>
          {t("checkout.frame.back")}
        </LocaleLink>
        <div className="absolute start-1/2 -translate-x-1/2 rtl:translate-x-1/2">
          <NavbarBrand />
        </div>
        {/* Not on phones (QA-53, the owner: "remove it"): there it was a lone padlock; the payment
            section says the payment is secure. */}
        <p className="m-0 inline-flex items-center gap-1.5 text-caption font-medium text-[var(--ink-2)] max-[767px]:hidden">
          <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <rect x="4" y="9" width="12" height="8" rx="1.5" />
            <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
          </svg>
          <span>{t("checkout.frame.secure")}</span>
        </p>
      </div>
    </header>
  );
}

/**
 * The store's policies and how to reach it; nothing else. The pages are the ones the market
 * publishes for each policy type (UAE-G457); a type it does not publish is left out.
 */
export function CheckoutFooter() {
  const t = useShopCopy();
  const links = policyLinkList(usePolicyLinks()).map((link) => ({ href: link.href, label: t(link.label) }));
  return (
    <footer className="mt-10 border-t border-[var(--line)] bg-[var(--cream)]">
      <nav aria-label={t("checkout.frame.policies")} className={`${bar} flex-wrap justify-center gap-x-5 gap-y-1 py-5`}>
        {links.map((link) => (
          <LocaleLink key={link.href} href={link.href} className="inline-flex min-h-11 items-center text-caption text-[var(--ink-2)] underline-offset-4 hover:underline">
            {link.label}
          </LocaleLink>
        ))}
        <LocaleLink href="/contact" className="inline-flex min-h-11 items-center text-caption text-[var(--ink-2)] underline-offset-4 hover:underline">
          {t("nav.help")}
        </LocaleLink>
      </nav>
    </footer>
  );
}
