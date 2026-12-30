"use client";

import type { SignInLink } from "@/features/auth/hooks/useSignInLink";
import { MediaImage } from "@/components/ui/MediaImage";
import { useEffect, useId, useRef, type MouseEvent } from "react";
import { SessionSwitch, type SessionView } from "@/features/auth/components/SessionSwitch";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { IconButton, cx, useSlidingModal } from "../../ui";
import { SapilLink } from "../shared/SapilLink";
import { ChevronDownIcon, CloseIcon } from "../shared/icons";
import type { SapilLogo } from "./SapilHeader";
import { SapilLocaleSwitcher } from "./SapilLocaleSwitcher";
import { allOptions, type MenuItem, type ShopByChip } from "./shellData";

export type SapilPhoneMenuProps = {
  open: boolean;
  onClose: () => void;
  logo: SapilLogo;
  menu: MenuItem[];
  quickLinks: Array<Pick<ShopByChip, "id" | "label" | "href" | "sale">>;
  /** Signed in or not (null until the session is known: the first paint's mark decides). */
  session: SessionView;
  /** Sign in and come back to this page, with its query and section. */
  signIn: SignInLink;
  onOpenSearch: () => void;
};

/** v9 `.mnav`: the menu as a panel from the reading start, dropdowns as folding sections. */
export function SapilPhoneMenu({ open, onClose, logo, menu, quickLinks, session, signIn, onOpenSearch }: SapilPhoneMenuProps) {
  const t = useSapilCopy();
  const titleId = useId();
  const quickId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      opener.current?.focus?.();
      opener.current = null;
      return;
    }
    opener.current = document.activeElement as HTMLElement | null;
  }, [open]);
  // A modal <dialog> while open (UAE-G373): page behind inert, Tab kept in the menu, Escape closes.
  const { dialogProps, panelRef } = useSlidingModal(open, onClose, closeRef);

  const closeOnLink = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("a")) onClose();
  };

  return (
    <dialog {...dialogProps} aria-labelledby={titleId}>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cx(
          "fixed inset-0 bg-[var(--brand-overlay-scrim)] [transition:opacity_.25s] z-[60]",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        )}
      />
      <nav
        ref={panelRef}
        inert={!open}
        onClick={closeOnLink}
        className={cx(
          "fixed top-0 bottom-0 start-0 w-[min(360px,88%)] bg-sapil-white z-[61] flex flex-col pt-[16px] px-[20px] pb-[24px] overflow-y-auto [transition:transform_.35s_var(--sapil-ease)]",
          open ? "[transform:none]" : "[transform:translateX(-100%)] rtl:[transform:translateX(100%)]",
        )}
      >
        {/* Rendered on every page (closed): a heading for screen readers, not an h2 tag (SEO audit p12). */}
        <div id={titleId} role="heading" aria-level={2} className="sr-only">
          {t("shell.menu")}
        </div>
        <div className="flex justify-between items-center mb-[8px]">
          <MediaImage src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} className="h-[44px] w-auto" />
          <IconButton ref={closeRef} label={t("shell.closeMenu")} onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>
        <div className="flex flex-col mb-[24px]">
          {menu.map((item) => {
            const options = allOptions(item);
            if (!options.length) {
              return item.href ? (
                <SapilLink
                  key={item.id}
                  href={item.href}
                  className="text-[15px] font-[500] py-[14px] px-[4px] border-b border-sapil-line"
                >
                  {item.label}
                </SapilLink>
              ) : null;
            }
            return (
              <details key={item.id} className="group border-b border-sapil-line">
                <summary className="flex justify-between items-center text-[15px] font-[500] py-[14px] px-[4px] cursor-pointer list-none [&::-webkit-details-marker]:hidden [&_svg]:w-[18px] [&_svg]:h-[18px] [&_svg]:[transition:transform_.2s_var(--sapil-ease)] group-open:[&_svg]:[transform:rotate(180deg)]">
                  {item.label}
                  <ChevronDownIcon />
                </summary>
                <div className="flex flex-col pt-0 pe-[4px] pb-[12px] ps-[12px]">
                  {options.map((o) => (
                    <SapilLink key={o.id} href={o.href} className="text-[14px] font-[500] py-[9px] text-sapil-ink-2">
                      {o.label}
                    </SapilLink>
                  ))}
                  {item.href ? (
                    <SapilLink href={item.href} className="text-[14px] font-[500] py-[9px] text-sapil-ink-2">
                      {t("shell.menuSeeAll", { label: item.label })}
                    </SapilLink>
                  ) : null}
                </div>
              </details>
            );
          })}
        </div>
        {quickLinks.length ? (
          <>
            <p id={quickId} className="text-[12px] font-[500] tracking-[.08em] uppercase text-sapil-ink-2 me-[8px] mb-[12px]">
              {t("shell.quickLinks")}
            </p>
            <div role="group" aria-labelledby={quickId} className="flex flex-wrap gap-[8px] mb-[8px]">
              {quickLinks.map((q) => (
                <SapilLink
                  key={q.id}
                  href={q.href}
                  className={cx(
                    "text-[14px] font-[500] border border-sapil-line-2 rounded-full py-[8px] px-[14px]",
                    q.sale && "text-sapil-sale",
                  )}
                >
                  {q.label}
                </SapilLink>
              ))}
            </div>
          </>
        ) : null}
        <div className="flex gap-[20px] mt-[24px] text-[14px] font-[500] [&>*]:underline [&>*]:underline-offset-[3px]">
          <SessionSwitch
            view={session}
            signedIn={<SapilLink href="/account">{t("shell.accountLinkSignedIn")}</SapilLink>}
            signedOut={<SapilLink {...signIn}>{t("shell.accountLink")}</SapilLink>}
          />
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSearch();
            }}
          >
            {t("shell.search")}
          </button>
        </div>
        <SapilLocaleSwitcher className="mt-[24px]" />
      </nav>
    </dialog>
  );
}
