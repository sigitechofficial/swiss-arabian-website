"use client";

import { Fragment, useRef, useState, type TransitionEvent } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { RoundCloseIcon } from "@/components/ui/RoundCloseIcon";
import { SideSheet } from "@/components/ui/SideSheet";
import { useSignInLink } from "@/features/auth/hooks/useSignInLink";
import { SessionSwitch } from "@/features/auth/components/SessionSwitch";
import type { ChromeNavItem } from "@/features/home/constants/chromeNav";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  mobileNav,
  mobileNavAccount,
  mobileNavClose,
  mobileNavFeatured,
  mobileNavFeaturedList,
  mobileNavFrame,
  mobileNavGroupLabel,
  mobileNavHead,
  mobileNavLink,
  mobileNavList,
  mobileNavPane,
  mobileNavPanel,
  mobileNavPanelHead,
  mobileNavSearch,
  mobileNavSub,
  mobileNavSubLabel,
  mobileNavTrack,
  primaryNavLinkAccent,
} from "@/styles/siteChrome";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { NavbarMobileFooter } from "./NavbarMobileFooter";
import { MenuProductCard } from "../MenuProductCard";
import { MenuLinkName } from "./MenuLinkName";
import { useMenuShowcase } from "../useMenuShowcase";
import type { NavbarChrome } from "./useNavbarChrome";

type GroupItem = Exclude<ChromeNavItem, { type: "link" }>;

/** Points to the reading end (flipped in Arabic by the row's style). */
function ChevronIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M7.5 4.5 13 10l-5.5 5.5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/** The category's best sellers, as its desktop mega panel shows them (useMenuShowcase). */
function PanelFeatured({ group, onPick }: { group: GroupItem; onPick: () => void }) {
  const t = useShopCopy();
  const { products, waiting } = useMenuShowcase(group.href, 2);
  if (waiting || !products.length) return null;
  return (
    <section className={mobileNavFeatured} aria-labelledby={`mfeat-${group.id}`}>
      <h4 id={`mfeat-${group.id}`}>{t("nav.featured", { category: group.label })}</h4>
      <ul className={mobileNavFeaturedList} role="list">
        {products.map((product) => (
          <MenuProductCard key={product.id} product={product} onPick={onPick} />
        ))}
      </ul>
    </section>
  );
}

/**
 * The phone menu (the owner, 2026-12-11; desktop's mega menu, made for one hand): search and close on one line, the
 * account line, the categories, a category's own panel (back, title, "Shop all", its groups and its
 * best sellers), "Discover", then a quiet block of wishlist, help and the shop's settings.
 */
export function NavbarMobile({
  chrome,
  items,
}: {
  chrome: NavbarChrome;
  items: readonly ChromeNavItem[];
}) {
  const t = useShopCopy();
  const signIn = useSignInLink();
  const firstName = useAuthStore((s) => s.user?.firstName?.trim() || null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const openGroup = items.find(
    (item): item is GroupItem => item.type !== "link" && item.id === chrome.mobileGroup,
  );
  // The panel keeps its last category while it slides back out (no blank pane mid-slide).
  const [shownGroup, setShownGroup] = useState<GroupItem | null>(null);
  if (openGroup && openGroup.id !== shownGroup?.id) setShownGroup(openGroup);
  const panelGroup = openGroup ?? shownGroup;
  const close = () => chrome.setMobileOpen(false);
  const listPictures = items.some((item) => item.picture);
  const panelPictures = panelGroup?.groups.some((group) => group.links.some((link) => link.picture)) ?? false;

  // Focus moves when the slide has ended, and never scrolls: focusing the panel mid-slide made
  // the browser scroll it into view at once, so it snapped in (the owner: "the movement is jerky").
  const onSlideEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (openGroup) backRef.current?.focus({ preventScroll: true });
    else openerRef.current?.focus({ preventScroll: true });
  };

  return (
    <SideSheet
      open={chrome.mobileOpen}
      onClose={close}
      side="start"
      labelledBy="mobile-nav-title"
      initialFocus={closeRef}
    >
      <div className={mobileNavFrame}>
        <div className={mobileNavTrack} data-panel={openGroup ? "open" : "closed"} onTransitionEnd={onSlideEnd}>
          <div className={`${mobileNavPane} ${mobileNav}`} id="mobile-nav" inert={openGroup ? true : undefined}>
            <div className={mobileNavHead}>
              <h2 id="mobile-nav-title" className="sr-only">
                {t("nav.menu")}
              </h2>
              <button
                type="button"
                className={mobileNavSearch}
                onClick={() => {
                  close();
                  chrome.setSearchOpen(true);
                }}
              >
                <SearchIcon />
                <span className="min-w-0 truncate">{t("search.overlay.placeholder")}</span>
              </button>
              <button ref={closeRef} type="button" className={mobileNavClose} aria-label={t("nav.closeMenu")} onClick={close}>
                <RoundCloseIcon />
              </button>
            </div>

            <p className={mobileNavAccount}>
              <SessionSwitch
                view={chrome.session}
                signedIn={
                  <>
                    <LocaleLink href="/account" onClick={close}>
                      {firstName ? t("nav.hello", { name: firstName }) : t("pages.title.account")}
                    </LocaleLink>
                    <span aria-hidden="true">·</span>
                    <LocaleLink href="/account/orders" onClick={close}>
                      {t("nav.myOrders")}
                    </LocaleLink>
                  </>
                }
                signedOut={
                  <>
                    <LocaleLink
                      href={signIn.href}
                      onClick={(event) => {
                        signIn.onClick(event);
                        close();
                      }}
                    >
                      {t("auth.signIn")}
                    </LocaleLink>
                    <span aria-hidden="true">·</span>
                    <LocaleLink href="/register" onClick={close}>
                      {t("auth.createAccount")}
                    </LocaleLink>
                  </>
                }
              />
            </p>

            <ul className={mobileNavList} role="list">
              {items.map((item) =>
                item.type === "link" ? (
                  <li key={item.label}>
                    <LocaleLink
                      className={item.accent ? `${mobileNavLink} ${primaryNavLinkAccent}` : mobileNavLink}
                      href={item.href}
                      onClick={close}
                    >
                      <MenuLinkName picture={item.picture} withPictures={listPictures}>
                        {item.label}
                      </MenuLinkName>
                    </LocaleLink>
                  </li>
                ) : (
                  <li key={item.id}>
                    <button
                      className={mobileNavLink}
                      type="button"
                      aria-haspopup="true"
                      aria-expanded={openGroup?.id === item.id}
                      aria-controls="mobile-nav-panel"
                      onClick={(event) => {
                        openerRef.current = event.currentTarget;
                        chrome.setMobileGroup(item.id);
                      }}
                    >
                      <MenuLinkName picture={item.picture} withPictures={listPictures}>
                        {item.label}
                      </MenuLinkName>
                      <ChevronIcon />
                    </button>
                  </li>
                ),
              )}
            </ul>

            <section aria-labelledby="mobile-nav-discover">
              <h3 id="mobile-nav-discover" className={mobileNavGroupLabel}>
                {t("nav.discover")}
              </h3>
              <ul className={mobileNavList} role="list">
                <li>
                  <LocaleLink className={mobileNavLink} href="/our-story" onClick={close}>
                    {t("pages.ourStory.title")}
                  </LocaleLink>
                </li>
                <li>
                  <LocaleLink className={mobileNavLink} href="/store-locator" onClick={close}>
                    {t("nav.storeLocator")}
                  </LocaleLink>
                </li>
              </ul>
            </section>

            <NavbarMobileFooter chrome={chrome} />
          </div>

          <section
            className={`${mobileNavPane} ${mobileNavPanel}`}
            id="mobile-nav-panel"
            aria-labelledby={panelGroup ? `mlabel-${panelGroup.id}` : undefined}
            inert={openGroup ? undefined : true}
          >
            {panelGroup ? (
              <>
                <div className={mobileNavPanelHead}>
                  <button
                    ref={backRef}
                    type="button"
                    className={`${mobileNavClose} me-0 rtl:[&_svg]:-scale-x-100`}
                    aria-label={t("nav.menuBack")}
                    onClick={() => chrome.setMobileGroup(null)}
                  >
                    <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <path d="M12.5 4.5 7 10l5.5 5.5" />
                    </svg>
                  </button>
                  <h3 id={`mlabel-${panelGroup.id}`}>{panelGroup.label}</h3>
                  <button type="button" className={mobileNavClose} aria-label={t("nav.closeMenu")} onClick={close}>
                    <RoundCloseIcon />
                  </button>
                </div>
                <ul className={mobileNavSub} role="list">
                  <li className="pt-1">
                    {/* "Shop all" reads the same whatever the CMS label's case ("All PERFUMES", UAE-G848);
                        its name adds the group's label. */}
                    <LocaleLink
                      href={panelGroup.href}
                      onClick={close}
                      id={`mall-${panelGroup.id}`}
                      aria-labelledby={`mall-${panelGroup.id} mlabel-${panelGroup.id}`}
                      className="font-semibold"
                    >
                      {t("nav.shopAll")}
                    </LocaleLink>
                  </li>
                  {panelGroup.groups.map((group) => (
                    <Fragment key={group.heading}>
                      <li className={mobileNavSubLabel}>
                        {group.href ? (
                          <LocaleLink href={group.href} onClick={close}>
                            {group.heading}
                          </LocaleLink>
                        ) : (
                          group.heading
                        )}
                      </li>
                      {group.links.map((link, index) => (
                        // CMS links may have no label in a language: the position keeps keys unique.
                        <li key={`${index}:${link.label}`}>
                          <LocaleLink href={link.href} onClick={close}>
                            <MenuLinkName picture={link.picture} withPictures={panelPictures}>
                              {link.label}
                            </MenuLinkName>
                          </LocaleLink>
                        </li>
                      ))}
                    </Fragment>
                  ))}
                </ul>
                <PanelFeatured group={panelGroup} onPick={close} />
              </>
            ) : null}
          </section>
        </div>
      </div>
    </SideSheet>
  );
}
