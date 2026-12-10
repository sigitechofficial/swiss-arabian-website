"use client";

import { Fragment, useRef } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { SideSheet } from "@/components/ui/SideSheet";
import {
  PRIMARY_NAV,
  type ChromeNavItem,
} from "@/features/home/constants/chromeNav";
import {
  mobileNav,
  mobileNavClose,
  mobileNavHead,
  mobileNavLink,
  mobileNavList,
  mobileNavSub,
  mobileNavSubLabel,
} from "@/styles/siteChrome";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { CaretIcon } from "./NavbarIcons";
import { NavbarMobileFooter } from "./NavbarMobileFooter";
import type { NavbarChrome } from "./useNavbarChrome";

export function NavbarMobile({
  chrome,
  items = PRIMARY_NAV,
}: {
  chrome: NavbarChrome;
  items?: readonly ChromeNavItem[];
}) {
  const t = useShopCopy();
  const closeRef = useRef<HTMLButtonElement>(null);
  // A real modal dialog (UAE-G843): focus moves into it, Tab stays inside, Escape and the backdrop
  // close it, the page behind is inert, and focus goes back to the menu button. It slides in from
  // the reading start (the right in Arabic).
  return (
    <SideSheet
      open={chrome.mobileOpen}
      onClose={() => chrome.setMobileOpen(false)}
      side="start"
      labelledBy="mobile-nav-title"
      initialFocus={closeRef}
    >
    <div className={mobileNav} id="mobile-nav">
      <div className={mobileNavHead}>
        <h2 id="mobile-nav-title" className="m-0 text-body-lg font-semibold">
          {t("nav.menu")}
        </h2>
        <button
          ref={closeRef}
          type="button"
          className={mobileNavClose}
          aria-label={t("nav.closeMenu")}
          onClick={() => chrome.setMobileOpen(false)}
        >
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>
      <ul className={mobileNavList} role="list">
        {items.map((item) => {
          if (item.type === "link") {
            return (
              <li key={item.label}>
                <LocaleLink
                  className={mobileNavLink}
                  href={item.href}
                  onClick={() => chrome.setMobileOpen(false)}
                >
                  {item.label}
                </LocaleLink>
              </li>
            );
          }

          const expanded = chrome.mobileGroup === item.id;
          return (
            <li key={item.id}>
              <button
                className={mobileNavLink}
                type="button"
                aria-expanded={expanded}
                aria-controls={`msub-${item.id}`}
                onClick={() => chrome.setMobileGroup(expanded ? null : item.id)}
              >
                <span id={`mlabel-${item.id}`}>{item.label}</span>
                <CaretIcon />
              </button>
              <ul
                className={mobileNavSub}
                id={`msub-${item.id}`}
                role="list"
                hidden={!expanded}
              >
                <li>
                  {/* "Shop all" reads the same whatever the CMS label's case ("All PERFUMES", UAE-G848);
                      its name adds the group's label. */}
                  <LocaleLink
                    href={item.href}
                    onClick={() => chrome.setMobileOpen(false)}
                    id={`mall-${item.id}`}
                    aria-labelledby={`mall-${item.id} mlabel-${item.id}`}
                  >
                    {t("nav.shopAll")}
                  </LocaleLink>
                </li>
                {item.groups.map((group) => (
                  <Fragment key={group.heading}>
                    <li className={mobileNavSubLabel}>
                      {group.href ? (
                        <LocaleLink
                          href={group.href}
                          onClick={() => chrome.setMobileOpen(false)}
                        >
                          {group.heading}
                        </LocaleLink>
                      ) : (
                        group.heading
                      )}
                    </li>
                    {group.links.map((link, index) => (
                      // CMS links may have no label in a language: the position keeps keys unique.
                      <li key={`${index}:${link.label}`}>
                        <LocaleLink
                          href={link.href}
                          onClick={() => chrome.setMobileOpen(false)}
                        >
                          {link.label}
                        </LocaleLink>
                      </li>
                    ))}
                  </Fragment>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      <NavbarMobileFooter chrome={chrome} />
    </div>
    </SideSheet>
  );
}
