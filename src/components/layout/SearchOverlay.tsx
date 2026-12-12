"use client";

import { getBrand } from "@/lib/brand";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useEffect, useMemo, useRef } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { m, type Variants } from "framer-motion";
import { useHeaderSearch } from "@/features/search/hooks/useHeaderSearch";
import { formatMoney } from "@/lib/format/money";
import { visuallyHidden } from "@/styles/siteChrome";
import { MediaImage } from "@/components/ui/MediaImage";
import { ForwardArrow } from "@/components/ui/ForwardArrow";
import { SEARCH_IDLE_SHORTCUTS } from "@/features/search/constants";
import { readRecentSearches } from "@/features/search/utils/recentSearches";
import { useNewLaunchesPreview } from "@/features/search/hooks/useNewLaunchesPreview";
import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
import { MarkdownPrice, PromoPrice, promoPriceBelow } from "@/features/catalog/components/MarkdownPrice";
import { optimizedImageUrl } from "@/lib/images/optimizedImageUrl";
import type { ProductSummary } from "@/features/catalog/types/product";

// Same eased, no-slam entrance language as the mega menu (`SiteHeader`'s
// `megaPanelVariants`) — scrim fades while the dock scales/drops in from a
// touch above rest, so the whole thing feels like one smooth reveal rather
// than a hard cut.
const scrimVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.16, ease: [0.22, 0.61, 0.36, 1] } },
};

// `x` stays a fixed "-50%" (the dock is centered via `left: 50%` in CSS) —
// framer-motion writes the whole `transform` inline once any of x/y/scale
// animate, so the horizontal centering has to travel through the variants
// too or it gets clobbered by the animated transform.
const dockVariants: Variants = {
  hidden: { opacity: 0, x: "-50%", y: -10, scale: 0.98 },
  visible: {
    opacity: 1,
    x: "-50%",
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: [0.22, 0.61, 0.36, 1] },
  },
};

const OVERLAY_LIMIT = 8;

/** Header search — live predictive hits (name-first, typo-tolerant) over a
 *  translucent scrim. Submit opens `/search?q=` so the same matcher runs on
 *  a dedicated results URL. */
export function SearchOverlay() {
  const t = useShopCopy();
  // Open state, query, live hits and navigation live in the shared hook.
  const {
    open,
    setOpen,
    query,
    setQuery,
    activeIndex,
    setActiveIndex,
    hits,
    search,
    hasQuery,
    searching,
    noMatches,
    goToResults,
    goToHit,
  } = useHeaderSearch({ limit: OVERLAY_LIMIT });
  const inputRef = useRef<HTMLInputElement>(null);
  // Read each time the overlay opens, so a search made a moment ago is listed (browser only;
  // the overlay is never server-rendered open).
  const recents = useMemo(() => (open ? readRecentSearches() : []), [open]);
  // The same offer price the product cards show (an automatic discount), not only the list price:
  // the suggestions said ⃃49.00 for a product on sale at ⃃24.50.
  const cardOffer = useCardOffers(hits.map((hit) => hit.id));
  // "New in" when the field is empty, as the desktop search shows.
  const newest = useNewLaunchesPreview(open);
  const newestOffer = useCardOffers(newest.slice(0, 3).map((product) => product.id));
  // The height left above a phone's keyboard (the visual viewport): the results fit there and
  // scroll, instead of running under the keyboard (the owner: "I can't scroll in it until I close
  // the keyboard").
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return undefined;
    const apply = () => rootRef.current?.style.setProperty("--search-vvh", `${Math.round(viewport.height)}px`);
    apply();
    viewport.addEventListener("resize", apply);
    return () => viewport.removeEventListener("resize", apply);
  }, [open]);


  // Closing takes the dialog off the page at once: it used to stay while a fade-out ran, and on the
  // live site that fade never finished when a link in it changed the page, so an invisible dialog
  // stayed over the results page and blocked it ("See all isn't navigating correctly", 2026-12-11).
  // Only the opening is animated.
  return (
    <>
      {open ? (
        // One modal dialog (UAE-G373): focus starts in the search field and stays in the overlay,
        // the page behind is inert, Escape closes.
        <ModalDialog open onClose={() => setOpen(false)} label={t("nav.search")} initialFocus={inputRef} className="z-[200]">
        <div id="ai-search" ref={rootRef} className="pointer-events-auto absolute inset-0">
          <m.div
            className="absolute inset-0 bg-[var(--brand-overlay-scrim)]"
            variants={scrimVariants}
            initial="hidden"
            animate="visible"
            onClick={() => setOpen(false)}
          />
          <m.div
            // Phones: the whole screen (a keyboard leaves little room for a floating box), and only as tall as
            // the part above the keyboard (--search-vvh), so its list scrolls in view.
            className="absolute top-[88px] left-1/2 flex w-[min(720px,calc(100%-32px))] flex-col gap-2.5 will-change-transform max-[640px]:top-0 max-[640px]:h-[var(--search-vvh,100dvh)] max-[640px]:w-full max-[640px]:gap-0 max-[640px]:bg-[var(--brand-surface)]"
            variants={dockVariants}
            initial="hidden"
            animate="visible"
          >
            <form
              className="flex h-14 items-center gap-1.5 rounded-full border border-white/12 bg-[var(--ink)] p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.28)] max-[640px]:h-auto max-[640px]:shrink-0 max-[640px]:gap-3 max-[640px]:rounded-none max-[640px]:border-0 max-[640px]:border-b max-[640px]:border-[var(--line)] max-[640px]:bg-[var(--brand-surface)] max-[640px]:px-4 max-[640px]:pt-[max(0.75rem,env(safe-area-inset-top,0px))] max-[640px]:pb-3 max-[640px]:shadow-none"
              autoComplete="off"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                goToResults();
              }}
            >
              <button
                type="button"
                className="flex size-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-white/8 text-[var(--white)] hover:bg-white/16 max-[640px]:hidden [&_svg]:size-3.5"
                aria-label={t("search.overlay.close")}
                onClick={() => setOpen(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              <label className={visuallyHidden} htmlFor="ai-search-input">
                {t("search.overlay.label")}
              </label>
              <input
                ref={inputRef}
                id="ai-search-input"
                type="search"
                name="q"
                maxLength={140}
                placeholder={t("search.overlay.placeholder")}
                enterKeyHint="search"
                autoComplete="off"
                aria-autocomplete="list"
                aria-controls="ai-search-results"
                // Nothing is picked until the arrow keys pick it: a phone showed the first product as chosen.
                aria-activedescendant={activeIndex >= 0 && hits[activeIndex] ? `ai-search-hit-${hits[activeIndex].id}` : undefined}
                className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 font-[inherit] text-body text-[var(--white)] outline-none placeholder:text-white/50 max-[640px]:h-11 max-[640px]:rounded-full max-[640px]:border max-[640px]:border-[var(--line)] max-[640px]:bg-transparent max-[640px]:ps-4 max-[640px]:pe-10 max-[640px]:text-body-lg max-[640px]:font-semibold max-[640px]:text-[var(--ink)] max-[640px]:placeholder:font-normal max-[640px]:placeholder:text-[var(--ink-2)] [&::-webkit-search-cancel-button]:hidden"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(-1);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    if (!hits.length) return;
                    setActiveIndex((i) => (i + 1) % hits.length);
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    if (!hits.length) return;
                    setActiveIndex((i) => (i <= 0 ? hits.length - 1 : i - 1));
                  } else if (e.key === "Enter" && hasQuery && hits.length && !e.metaKey && !e.ctrlKey) {
                    // Enter with nothing picked submits the form: the full results page.
                    if (document.activeElement === inputRef.current && activeIndex >= 0 && hits[activeIndex]) {
                      e.preventDefault();
                      goToHit(activeIndex);
                    }
                  }
                }}
              />
              {/* Phones: clear the field and close, as on the reference (the keyboard's Search key submits). */}
              {query ? (
                <button
                  type="button"
                  className="-ms-11 hidden size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--ink-2)] max-[640px]:flex [&_svg]:size-4"
                  aria-label={t("search.clear")}
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(-1);
                    inputRef.current?.focus();
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="m9 9 6 6M15 9l-6 6" />
                  </svg>
                </button>
              ) : null}
              <button
                type="button"
                className="hidden size-11 shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-[var(--ink)] max-[640px]:flex [&_svg]:size-7"
                aria-label={t("search.overlay.close")}
                onClick={() => setOpen(false)}
              >
                <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                  <circle cx="14" cy="14" r="12.5" />
                  <path d="M10 10l8 8M18 10l-8 8" />
                </svg>
              </button>
              <button type="submit" className="flex size-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--copper)] text-[var(--white)] hover:bg-[var(--copper-deep)] max-[640px]:hidden [&_svg]:size-3.5" aria-label={t("nav.search")}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </button>
            </form>

            <div
              // Scrolling the results puts the keyboard away, so the whole list is in view.
              onTouchMove={() => {
                if (document.activeElement === inputRef.current) inputRef.current?.blur();
              }}
              className="max-h-[min(62vh,480px)] overflow-y-auto overscroll-contain rounded-[20px] border border-[var(--line)] bg-[var(--white)] shadow-[0_16px_48px_rgba(0,0,0,0.14)] [scrollbar-width:none] max-[640px]:max-h-none max-[640px]:min-h-0 max-[640px]:flex-1 max-[640px]:rounded-none max-[640px]:border-0 max-[640px]:shadow-none max-[640px]:bg-[var(--brand-surface)] [&::-webkit-scrollbar]:hidden">
              {/* An empty field offers the shopper's recent searches and popular ones (UAE-G847). */}
              {hasQuery ? null : <SearchIdle recents={recents} newest={newest} offerOf={newestOffer} onRecent={(q) => goToResults(q)} onLeave={() => setOpen(false)} />}
              <p className="m-0 px-[18px] pt-4 pb-2 text-caption tracking-[0.08em] text-[var(--ink-2)] uppercase" hidden={!hasQuery || hits.length === 0}>
                {t("search.overlay.suggestions")}
              </p>
              <ul className="m-0 list-none px-2 pt-1 pb-3 max-[640px]:px-4" id="ai-search-results" role="listbox">
                {hits.map((product, index) => {
                  const offerPrice = promoPriceBelow(product.price, cardOffer(product.id).promoPrice);
                  return (
                  <li key={product.id} role="presentation" className="max-[640px]:border-b max-[640px]:border-[var(--line)] max-[640px]:last:border-b-0">
                    <LocaleLink
                      id={`ai-search-hit-${product.id}`}
                      className="flex items-center gap-3.5 rounded-[14px] px-3 py-2.5 text-start text-inherit no-underline transition-colors hover:bg-[var(--cream-2)] aria-selected:bg-[var(--cream-2)] max-[640px]:rounded-none max-[640px]:px-0 max-[640px]:py-3.5 max-[640px]:hover:bg-transparent"
                      href={`/products/${product.slug}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => setOpen(false)}
                    >
                      {product.imageUrl ? (
                        <MediaImage className="size-[52px] shrink-0 object-contain max-[640px]:size-16" src={product.imageUrl} alt="" width={64} height={64} />
                      ) : (
                        <span className="block size-[52px] shrink-0 rounded-[10px] bg-[var(--cream-2)] max-[640px]:size-16" aria-hidden="true" />
                      )}
                      {/* Name, then its line, then the price on a line of its own: a long line never hides
                          the price (UAE-G847). */}
                      <span className="min-w-0 flex-1">
                        <span className="block text-body font-semibold text-[var(--ink)] max-[640px]:text-label max-[640px]:tracking-[0.06em] max-[640px]:uppercase">{product.title}</span>
                        {/* Its type and size ("EDP - 75ML"), as the shop writes it; never the short
                            description (cut off on a phone) or the stock code. */}
                        {product.formatLabel ? (
                          <span className="mt-0.5 block text-label text-[var(--ink-2)]">{product.formatLabel}</span>
                        ) : null}
                        {product.price != null ? (
                          <span className="mt-0.5 block text-label font-semibold text-[var(--ink)]">
                            {offerPrice != null ? (
                              <PromoPrice price={product.price} promoPrice={offerPrice} markdown={product.markdown} currency={product.currency} />
                            ) : (
                              <>
                                <bdi dir="ltr">{formatMoney(product.price, product.currency)}</bdi>
                                <MarkdownPrice markdown={product.markdown} currency={product.currency} className="ms-[6px]" />
                              </>
                            )}
                          </span>
                        ) : null}
                      </span>
                      <span className="hidden shrink-0 text-[var(--ink)] max-[640px]:block rtl:[&_svg]:-scale-x-100 [&_svg]:size-4" aria-hidden="true">
                        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
                          <path d="M7.5 4.5 13 10l-5.5 5.5" />
                        </svg>
                      </span>
                    </LocaleLink>
                  </li>
                  );
                })}
              </ul>
              {hasQuery && hits.length ? (
                <div className="border-t border-[var(--line)] px-2 py-2">
                  <button
                    type="button"
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-0 bg-transparent px-3 text-start text-body-sm font-semibold text-[var(--ink)] hover:bg-[var(--cream-2)]"
                    onClick={() => goToResults()}
                  >
                    {search.total > hits.length ? t("search.drop.allResultsCount", { count: search.total }) : t("search.drop.allResults")}
                    <ForwardArrow />
                  </button>
                </div>
              ) : null}
              {/* The typed query's answer is on its way: placeholder rows, never "no matches" (UAE-G830). */}
              {searching && hits.length === 0 ? (
                <div className="px-2 pb-3" role="status" aria-live="polite">
                  <span className="sr-only">{t("search.searching")}</span>
                  {[0, 1, 2].map((row) => (
                    <div key={row} className="flex items-center gap-3 px-2.5 py-2" aria-hidden="true">
                      <span className="block size-[52px] shrink-0 animate-pulse rounded-[10px] bg-[var(--sand)]" />
                      <span className="grid flex-1 gap-1.5">
                        <span className="block h-3.5 w-2/3 animate-pulse rounded bg-[var(--sand)]" />
                        <span className="block h-3 w-1/3 animate-pulse rounded bg-[var(--sand)]" />
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
              <p className="m-0 px-[18px] pt-2 pb-[18px] text-body-sm text-[var(--ink-2)]" role="status" hidden={!hasQuery || !noMatches}>
                {t("search.overlay.empty")}
              </p>
            </div>
          </m.div>
        </div>
        </ModalDialog>
      ) : null}
    </>
  );
}

/** The empty field: recent searches (run again on tap) and the shop's popular ones. */
function SearchIdle({
  recents,
  newest,
  offerOf,
  onRecent,
  onLeave,
}: {
  recents: string[];
  /** The newest products, as the desktop search's "New in" shows them. */
  newest: ProductSummary[];
  /** Their offer price, as the product cards show it. */
  offerOf: (productId: string) => { promoPrice?: number | null };
  onRecent: (query: string) => void;
  onLeave: () => void;
}) {
  const t = useShopCopy();
  const kicker = "m-0 px-[18px] pt-4 pb-1 text-caption tracking-[0.08em] text-[var(--ink-2)] uppercase";
  const row =
    "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-0 bg-transparent px-3 text-start text-body-sm text-[var(--ink)] no-underline hover:bg-[var(--cream-2)]";
  return (
    <>
      {recents.length ? (
        <section aria-labelledby="ai-search-recent">
          <h2 className={kicker} id="ai-search-recent">
            {t("search.drop.recent")}
          </h2>
          <ul className="m-0 list-none px-2 pt-1 pb-1" role="list">
            {recents.map((item) => (
              <li key={item}>
                <button type="button" className={row} onClick={() => onRecent(item)}>
                  <span className="min-w-0 truncate">{item}</span>
                  <ForwardArrow />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="ai-search-popular">
        <h2 className={kicker} id="ai-search-popular">
          {t("search.drop.popular")}
        </h2>
        <ul className="m-0 list-none px-2 pt-1 pb-3" role="list">
          {SEARCH_IDLE_SHORTCUTS.map((item) => (
            <li key={item.href}>
              <LocaleLink href={item.href} className={row} onClick={onLeave}>
                <span className="min-w-0 truncate">{t(item.label)}</span>
                <ForwardArrow />
              </LocaleLink>
            </li>
          ))}
        </ul>
      </section>
      {newest.length ? (
        <section aria-labelledby="ai-search-new" className="pb-3">
          <div className="flex items-center justify-between pe-[18px]">
            <h2 className={kicker} id="ai-search-new">
              {t("search.newIn")}
            </h2>
            <LocaleLink href={`/collections/${getBrand().catalog.newInCollection}`} onClick={onLeave} className="pt-3 text-caption font-semibold text-[var(--ink)] underline underline-offset-4">
              {t("search.seeAll")}
            </LocaleLink>
          </div>
          <ul className="m-0 grid list-none grid-cols-3 gap-3 px-[18px] pt-2" role="list">
            {newest.slice(0, 3).map((product) => (
              <li key={product.id}>
                <LocaleLink href={`/products/${product.slug}`} onClick={onLeave} className="flex flex-col gap-1.5 text-caption text-[var(--ink)] no-underline">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={optimizedImageUrl(product.imageUrl, 120)} alt="" width={120} height={150} className="aspect-[4/5] w-full object-contain" />
                  ) : null}
                  <span className="line-clamp-2">{product.title}</span>
                  {product.price != null ? (
                    <NewInPrice product={product} promoPrice={offerOf(product.id).promoPrice} />
                  ) : null}
                </LocaleLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

/** A New in tile's price: the offer price with the old one struck out, as the product cards show it. */
function NewInPrice({ product, promoPrice }: { product: ProductSummary; promoPrice?: number | null }) {
  if (product.price == null) return null;
  const offerPrice = promoPriceBelow(product.price, promoPrice);
  return (
    <span className="font-semibold">
      {offerPrice != null ? (
        <PromoPrice price={product.price} promoPrice={offerPrice} markdown={product.markdown} currency={product.currency} />
      ) : (
        <bdi dir="ltr">{formatMoney(product.price, product.currency)}</bdi>
      )}
    </span>
  );
}
