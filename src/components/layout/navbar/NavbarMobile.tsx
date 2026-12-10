"use client";

import { Fragment, useLayoutEffect, useRef } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import {
  PRIMARY_NAV,
  type ChromeNavItem,
} from "@/features/home/constants/chromeNav";
import {
  mobileNav,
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
  const panelRef = useRef<HTMLDivElement>(null);
  // The menu reaches the bottom of the screen from wherever the header ends (C48). A fixed
  // "screen minus 116 px" left the page showing under it whenever the header was shorter (the top
  // strip hides on scroll) and cut it off when longer.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel || !chrome.mobileOpen) return;
    const fit = () => {
      const top = panel.getBoundingClientRect().top;
      panel.style.height = `${Math.max(0, Math.round(window.innerHeight - top))}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("resize", fit);
      panel.style.height = "";
    };
  }, [chrome.mobileOpen]);
  return (
    <div className={mobileNav} id="mobile-nav" hidden={!chrome.mobileOpen} ref={panelRef}>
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
                <span>{item.label}</span>
                <CaretIcon />
              </button>
              <ul
                className={mobileNavSub}
                id={`msub-${item.id}`}
                role="list"
                hidden={!expanded}
              >
                <li>
                  <LocaleLink
                    href={item.href}
                    onClick={() => chrome.setMobileOpen(false)}
                  >
                    {t("nav.allOf", { label: item.label })}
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
  );
}
