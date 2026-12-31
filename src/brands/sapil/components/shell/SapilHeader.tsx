"use client";

import type { SignInLink } from "@/features/auth/hooks/useSignInLink";
import { MediaImage } from "@/components/ui/MediaImage";
import { useEffect, useId, useRef, useState } from "react";
import { SessionSwitch, type SessionView } from "@/features/auth/components/SessionSwitch";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { IconButton, Wrap, cx } from "../../ui";
import { SapilLink } from "../shared/SapilLink";
import { AccountIcon, BagIcon, ChevronDownIcon, MenuIcon, SearchIcon } from "../shared/icons";
import { isCurrentHref, type MenuItem } from "./shellData";
import { MENU_SHOWCASE_IMAGE_WIDTH, useMenuShowcase } from "@/components/layout/useMenuShowcase";
import { SapilShopperPrice } from "../shared/SapilShopperPrice";
import { SizedImage } from "@/components/ui/SizedImage";

/** `footerSrc`: the white logo for the black footer (brand config), when there is one. */
export type SapilLogo = { src: string; alt: string; width: number; height: number; footerSrc?: string };

export type SapilHeaderProps = {
  logo: SapilLogo;
  menu: MenuItem[];
  /** Menu still loading: placeholders keep the header's height. */
  menuLoading?: boolean;
  /** Current path without the language prefix (marks the open page). */
  pathname: string;
  bagCount: number;
  /** Signed in or not (null until the session is known: the first paint's mark decides). */
  session: SessionView;
  /** Sign in and come back to this page, with its query and section. */
  signIn: SignInLink;
  onOpenMenu: () => void;
  onOpenSearch: () => void;
  onOpenBag: () => void;
};

const NAV_ITEM =
  "inline-flex items-center gap-[4px] h-[44px] px-[11px] rounded-[10px] text-[14px] font-[500] text-sapil-ink whitespace-nowrap [transition:background_.18s] hover:bg-sapil-sand aria-[current=page]:bg-sapil-sand";

/** A collection address of the menu (`/collections/<slug>`), the source of the panel's products. */
function isCollectionHref(href: string | null | undefined): href is string {
  return Boolean(href && /^\/collections\/[^/?#]+/.test(href));
}

/** The collections whose products the panel may show, in order: the item's own, then its collection links. */
function showcaseHrefs(item: MenuItem): string[] {
  const links = [item.href, ...item.options.map((o) => o.href), ...item.columns.flatMap((col) => col.links.map((l) => l.href))];
  return [...new Set(links.filter(isCollectionHref))];
}

const MENU_LINK =
  "block py-[6px] text-[14px] text-sapil-ink-2 whitespace-nowrap [transition:color_.18s,transform_.18s] hover:text-sapil-ink hover:[transform:translateX(3px)] rtl:hover:[transform:translateX(-3px)]";

/** A heading over a dropdown's links (the tab's name, or a column's own), with a line under it. */
const MENU_HEADING = "m-0 mb-[8px] pb-[10px] border-b border-sapil-line text-[15px] font-[600] text-sapil-ink";

const SHOWCASE_COUNT = 4;

/**
 * The panel's product tiles, as Swiss Arabian's menus (owner 2026-12-31): the collection's best
 * sellers whose pictures load (the shared `useMenuShowcase`), on Sapil's beige tile.
 */
function MegaProducts({ hrefs }: { hrefs: string[] }) {
  // A collection with nothing on sale in this market passes to the next one (owner 2026-12-31: a
  // collection whose products were all switched off left the panel without products).
  const [at, setAt] = useState(0);
  const { products, waiting } = useMenuShowcase(hrefs[at] ?? "", SHOWCASE_COUNT);
  const empty = !waiting && !products.length;
  // Adjusting state while rendering (as the menu's page-change reset below): no effect, no flash.
  if (empty && at < hrefs.length - 1) {
    setAt(at + 1);
    return null;
  }
  if (waiting) {
    return (
      <div aria-busy="true" className="grid grid-cols-[repeat(4,152px)] gap-[16px] max-1100:grid-cols-[repeat(3,152px)] max-1100:[&>*:nth-child(4)]:hidden">
        {Array.from({ length: SHOWCASE_COUNT }, (_, i) => (
          <span key={i} aria-hidden="true" className="block aspect-[4/5] rounded-[16px] bg-sapil-sand" />
        ))}
      </div>
    );
  }
  if (!products.length) return null;
  return (
    <ul role="list" className="grid grid-cols-[repeat(4,152px)] gap-[16px] m-0 p-0 list-none max-1100:grid-cols-[repeat(3,152px)] max-1100:[&>*:nth-child(4)]:hidden">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <SapilLink href={`/products/${product.slug}`} className="group flex flex-col">
            <span className="grid place-items-center aspect-[4/5] rounded-[16px] bg-sapil-sand overflow-hidden">
              <SizedImage
                width={MENU_SHOWCASE_IMAGE_WIDTH}
                src={product.image}
                alt=""
                decoding="async"
                className="h-[82%] w-auto object-contain [transition:transform_.35s_var(--sapil-ease)] group-hover:[transform:translateY(-4px)]"
              />
            </span>
            <span className="mt-[10px] text-[13px] font-[500] leading-[1.3] text-sapil-ink line-clamp-2">{product.name}</span>
            <SapilShopperPrice product={product} className="mt-[2px] text-[13px] tabular-nums text-sapil-ink-2" />
          </SapilLink>
        </li>
      ))}
    </ul>
  );
}

/** A dropdown: the menu's links on the start side, the collection's products on the end side (as Swiss Arabian). */
function MegaPanel({ item, id, onNavigate }: { item: MenuItem; id: string; onNavigate: () => void }) {
  const t = useSapilCopy();
  const productsHrefs = showcaseHrefs(item);
  return (
    <div
      id={id}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) onNavigate();
      }}
      className="absolute top-[calc(100%-4px)] left-1/2 [transform:translateX(-50%)] w-max max-w-[calc(100vw-48px)] bg-sapil-white rounded-[24px] p-[28px] z-[45] border border-sapil-line shadow-[0_30px_60px_-24px_rgba(0,0,0,.25)]"
    >
      {/* The panel is as wide as its links and products (owner 2026-12-31: no empty middle). */}
      <div className="flex items-start gap-[48px]">
        <div className="flex flex-col gap-[18px] min-w-0">
          <div className="flex flex-wrap gap-x-[48px] gap-y-[18px]">
            {item.options.length ? (
              <div className="min-w-[180px]">
              {/* The tab's name heads its links, as Swiss Arabian's menus (owner 2026-12-31). */}
              <p className={MENU_HEADING}>
                {item.href ? (
                  <SapilLink href={item.href} className="hover:text-sapil-accent">
                    {item.label}
                  </SapilLink>
                ) : (
                  item.label
                )}
              </p>
              {/* Up to six links in one column; more are shared evenly between two. */}
              <ul role="list" className={cx("m-0 p-0 list-none gap-x-[40px]", item.options.length > 6 && "columns-2")}>
                {item.options.map((o) => (
                  <li key={o.id} className="break-inside-avoid">
                    <SapilLink href={o.href} className={MENU_LINK}>
                      {o.label}
                    </SapilLink>
                  </li>
                ))}
              </ul>
              </div>
            ) : null}
            {item.columns.map((col) => (
              <div key={col.id} className="min-w-[140px]">
                <p className={MENU_HEADING}>{col.heading}</p>
                <ul role="list" className="m-0 p-0 list-none">
                  {col.links.map((o) => (
                    <li key={o.id}>
                      <SapilLink href={o.href} className={MENU_LINK}>
                        {o.label}
                      </SapilLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {item.href ? (
            <SapilLink
              href={item.href}
              className="self-start font-[500] text-[14px] border-b border-current pb-[2px] [transition:color_.18s] hover:text-sapil-accent"
            >
              {t("shell.menuSeeAll", { label: item.label })}
            </SapilLink>
          ) : null}
        </div>
        {productsHrefs.length ? <MegaProducts hrefs={productsHrefs} /> : null}
      </div>
    </div>
  );
}

/** v9 `.hdr`: logo, main menu with dropdown panels, search, account, bag with count. */
export function SapilHeader({
  logo,
  menu,
  menuLoading,
  pathname,
  bagCount,
  session,
  signIn,
  onOpenMenu,
  onOpenSearch,
  onOpenBag,
}: SapilHeaderProps) {
  const t = useSapilCopy();
  const baseId = useId();
  const [open, setOpen] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const navRef = useRef<HTMLElement>(null);

  const [lastCount, setLastCount] = useState(bagCount);
  const [bumps, setBumps] = useState(0);
  if (lastCount !== bagCount) {
    setLastCount(bagCount);
    if (bagCount > lastCount) setBumps((n) => n + 1);
  }

  // Close the dropdown when the page changes (adjusting state while rendering).
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(null);
  }

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      navRef.current?.querySelector<HTMLButtonElement>(`[data-dd="${open}"]`)?.focus();
    };
    document.addEventListener("click", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(
    () => () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    },
    [],
  );

  const hoverable = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;
  const enter = (id: string) => {
    if (!hoverable()) return;
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setOpen(id);
  };
  const leave = () => {
    if (!hoverable()) return;
    closeTimer.current = window.setTimeout(() => setOpen(null), 180);
  };

  return (
    <header
      data-sapil-header=""
      className={cx(
        "sticky top-0 z-[40] bg-sapil-white border-b border-sapil-line [transition:box-shadow_.2s]",
        scrolled && "shadow-[0_10px_24px_-20px_rgba(60,45,30,.4)]",
      )}
    >
      <Wrap className="relative flex items-center gap-[24px] h-[76px] max-1280:gap-[8px] max-900:h-[64px]">
        <span className="hidden max-1280:contents">
          <IconButton label={t("shell.openMenu")} onClick={onOpenMenu}>
            <MenuIcon />
          </IconButton>
        </span>
        <SapilLink href="/" aria-label={t("shell.home")} className="max-1280:mx-auto">
          <MediaImage
            src={logo.src}
            alt={logo.alt}
            width={logo.width}
            height={logo.height}
            preload
            className="h-[54px] w-auto max-900:h-[46px]"
          />
        </SapilLink>
        <nav ref={navRef} aria-label={t("shell.mainMenu")} className="flex items-center mx-auto max-1280:hidden">
          {menuLoading && !menu.length
            ? Array.from({ length: 6 }, (_, i) => (
                <span key={i} aria-hidden="true" className="mx-[11px] h-[12px] w-[64px] rounded-full loading-shape" />
              ))
            : menu.map((item) => {
                const hasPanel = item.options.length > 0 || item.columns.length > 0;
                const current = item.href ? isCurrentHref(item.href, pathname) : false;
                if (!hasPanel) {
                  return item.href ? (
                    <SapilLink
                      key={item.id}
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      className={NAV_ITEM}
                    >
                      {item.label}
                    </SapilLink>
                  ) : null;
                }
                const panelId = `${baseId}-mega-${item.id}`;
                const isOpen = open === item.id;
                return (
                  <div key={item.id} onMouseEnter={() => enter(item.id)} onMouseLeave={leave}>
                    <button
                      type="button"
                      data-dd={item.id}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      aria-current={current ? "page" : undefined}
                      onClick={() => setOpen(isOpen ? null : item.id)}
                      className={cx(
                        NAV_ITEM,
                        "aria-expanded:bg-sapil-sand [&_svg]:w-[16px] [&_svg]:h-[16px] [&_svg]:[transition:transform_.2s_var(--sapil-ease)] aria-expanded:[&_svg]:[transform:rotate(180deg)]",
                      )}
                    >
                      {item.label}
                      <ChevronDownIcon />
                    </button>
                    {isOpen ? <MegaPanel item={item} id={panelId} onNavigate={() => setOpen(null)} /> : null}
                  </div>
                );
              })}
        </nav>
        <div className="flex items-center gap-[2px] max-1280:min-w-[88px] max-1280:justify-end">
          <IconButton label={t("shell.search")} onClick={onOpenSearch}>
            <SearchIcon />
          </IconButton>
          <span className="contents max-1280:hidden">
            {/* Signed in or not from the first paint: no "Log in" flash for a signed-in shopper. */}
            <SessionSwitch
              view={session}
              signedIn={
                <IconButton label={t("shell.accountSignedIn")} href="/account" LinkComponent={SapilLink}>
                  <AccountIcon />
                </IconButton>
              }
              signedOut={
                <IconButton label={t("shell.account")} {...signIn} LinkComponent={SapilLink}>
                  <AccountIcon />
                </IconButton>
              }
            />
          </span>
          <IconButton label={t("shell.bagLabel", { count: bagCount })} onClick={onOpenBag}>
            <BagIcon />
            {/* v9 .bag-count; re-mounted (and bumped) only when the count goes up */}
            <span
              key={bumps}
              aria-hidden="true"
              className={cx(
                "absolute top-[4px] end-[2px] min-w-[18px] h-[18px] px-[5px] rounded-[9px] bg-sapil-accent text-sapil-white text-[11px] font-[500] grid place-items-center tabular-nums",
                bumps > 0 && "animate-sapil-bump",
              )}
            >
              {bagCount}
            </span>
          </IconButton>
        </div>
      </Wrap>
    </header>
  );
}
