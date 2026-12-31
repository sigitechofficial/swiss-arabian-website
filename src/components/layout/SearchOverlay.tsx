"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { getBrand } from "@/lib/brand";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useEffect, useMemo, useRef } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useMotionReady } from "@/lib/motion/motionReady";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { m, type Variants } from "framer-motion";
import { useHeaderSearch } from "@/features/search/hooks/useHeaderSearch";
import { roundCloseButton, visuallyHidden } from "@/styles/siteChrome";
import { MediaImage } from "@/components/ui/MediaImage";
import { RoundCloseIcon } from "@/components/ui/RoundCloseIcon";
import { ForwardArrow } from "@/components/ui/ForwardArrow";
import { useSearchShortcuts } from "@/features/search/hooks/useSearchShortcuts";
import { readRecentSearches } from "@/features/search/utils/recentSearches";
import { useNewLaunchesPreview } from "@/features/search/hooks/useNewLaunchesPreview";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { productTile, photoCorner } from "@/styles/productCard";
import type { ProductSummary } from "@/features/catalog/types/product";
import { SizedImage } from "@/components/ui/SizedImage";
import { SearchSuggestionText } from "@/features/search/components/SearchSuggestionText";
import { groupSearchNamed, searchNamedHref } from "@/features/search/api/searchReading";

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
    failed,
    goToResults,
    goToHit,
    goToNamed,
    completions,
    named,
    reading,
  } = useHeaderSearch({ limit: OVERLAY_LIMIT });
  // Above the products: the corrected spelling and ways to finish the words, then the collections,
  // families and notes they name (SEARCH-ENT). The arrow keys move through all of them.
  const typed = query.trim();
  const queryRows = [
    ...(reading?.correctedQuery && !completions.some((c) => c.query === reading.correctedQuery)
      ? [{ id: "ai-search-q-corrected", query: reading.correctedQuery, corrected: true }]
      : []),
    ...completions.slice(0, 3).map((c, i) => ({ id: `ai-search-q-${i}`, query: c.query, corrected: false })),
  ];
  // Grouped by kind, in the order shown (the arrows follow it).
  const namedGroups = groupSearchNamed(named.slice(0, 4));
  const namedRows = namedGroups.flatMap((group) => group.items).map((n) => ({ id: `ai-search-n-${n.kind}-${n.key}`, named: n }));
  const extraCount = queryRows.length + namedRows.length;
  const optionCount = extraCount + hits.length;
  const activeId =
    activeIndex < 0
      ? undefined
      : activeIndex < queryRows.length
        ? queryRows[activeIndex]?.id
        : activeIndex < extraCount
          ? namedRows[activeIndex - queryRows.length]?.id
          : hits[activeIndex - extraCount]
            ? `ai-search-hit-${hits[activeIndex - extraCount].id}`
            : undefined;
  const pickActive = () => {
    if (activeIndex < 0) return false;
    if (activeIndex < queryRows.length) goToResults(queryRows[activeIndex].query);
    else if (activeIndex < extraCount) goToNamed(namedRows[activeIndex - queryRows.length].named);
    else if (hits[activeIndex - extraCount]) goToHit(activeIndex - extraCount);
    else return false;
    return true;
  };
  // Hidden first only when the animation features are there to show it (798).
  const motionReady = useMotionReady();
  const inputRef = useRef<HTMLInputElement>(null);
  // Read each time the overlay opens, so a search made a moment ago is listed (browser only;
  // the overlay is never server-rendered open).
  const recents = useMemo(() => (open ? readRecentSearches() : []), [open]);
  // "New in" when the field is empty, as the desktop search shows.
  const newest = useNewLaunchesPreview(open);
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
            initial={motionReady ? "hidden" : false}
            animate="visible"
            onClick={() => setOpen(false)}
          />
          <m.div
            // Phones: the whole screen (a keyboard leaves little room for a floating box), and only as tall as
            // the part above the keyboard (--search-vvh), so its list scrolls in view.
            className="absolute top-[88px] left-1/2 flex w-[min(720px,calc(100%-32px))] flex-col gap-2.5 will-change-transform max-[640px]:top-0 max-[640px]:h-[var(--search-vvh,100dvh)] max-[640px]:w-full max-[640px]:gap-0 max-[640px]:bg-[var(--brand-surface)]"
            variants={dockVariants}
            initial={motionReady ? "hidden" : false}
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
                aria-activedescendant={activeId}
                className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 font-[inherit] text-body text-[var(--white)] outline-none placeholder:text-white/50 max-[640px]:h-11 max-[640px]:rounded-full max-[640px]:border max-[640px]:border-[var(--line)] max-[640px]:bg-transparent max-[640px]:ps-4 max-[640px]:pe-10 max-[640px]:text-body-lg max-[640px]:font-semibold max-[640px]:text-[var(--ink)] max-[640px]:placeholder:font-normal max-[640px]:placeholder:text-[var(--ink-2)] [&::-webkit-search-cancel-button]:hidden"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(-1);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    if (!optionCount) return;
                    setActiveIndex((i) => (i + 1) % optionCount);
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    if (!optionCount) return;
                    setActiveIndex((i) => (i <= 0 ? optionCount - 1 : i - 1));
                  } else if (e.key === "Enter" && hasQuery && optionCount && !e.metaKey && !e.ctrlKey) {
                    // Enter with nothing picked submits the form: the full results page.
                    if (document.activeElement === inputRef.current && pickActive()) e.preventDefault();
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
                className={`${roundCloseButton} hidden! max-[640px]:flex!`}
                aria-label={t("search.overlay.close")}
                onClick={() => setOpen(false)}
              >
                <RoundCloseIcon />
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
              {hasQuery ? null : <SearchIdle recents={recents} newest={newest} onRecent={(q) => goToResults(q)} onLeave={() => setOpen(false)} />}
              <div id="ai-search-results" role="listbox" aria-label={t("search.drop.suggestions")}>
              {hasQuery && queryRows.length ? (
                <ul className="m-0 list-none px-2 pt-2 pb-1 max-[640px]:px-4" role="group" aria-label={t("search.overlay.suggestions")}>
                  {queryRows.map((row, index) => (
                    <li key={row.id} role="presentation">
                      <button
                        type="button"
                        id={row.id}
                        role="option"
                        aria-selected={activeIndex === index}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => goToResults(row.query)}
                        className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[14px] border-0 bg-transparent px-3 text-start text-body-sm text-[var(--ink)] hover:bg-[var(--cream-2)] aria-selected:bg-[var(--cream-2)] max-[640px]:px-0"
                      >
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="shrink-0 text-[var(--ink-2)]">
                          <circle cx="11" cy="11" r="7" />
                          <path d="m20 20-3.5-3.5" />
                        </svg>
                        <span className="min-w-0 truncate">
                          {row.corrected ? t("search.didYouMean", { query: row.query }) : <SearchSuggestionText text={row.query} typed={typed} />}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {hasQuery
                ? namedGroups.map((group) => {
                    const label = t(`search.named.${group.kind}`, { count: group.items.length });
                    return (
                      <div key={group.kind} className="px-2 max-[640px]:px-4">
                        <p className="m-0 px-3 pt-2 pb-0.5 text-label font-medium text-[var(--ink-2)] max-[640px]:px-0" aria-hidden="true">
                          {label}
                        </p>
                        <ul className="m-0 list-none p-0" role="group" aria-label={label}>
                          {namedRows
                            .map((row, index) => ({ row, index }))
                            .filter(({ row }) => row.named.kind === group.kind)
                            .map(({ row, index }) => (
                              <li key={row.id} role="presentation">
                                <LocaleLink
                                  id={row.id}
                                  role="option"
                                  aria-selected={activeIndex === queryRows.length + index}
                                  href={searchNamedHref(row.named)}
                                  onMouseEnter={() => setActiveIndex(queryRows.length + index)}
                                  onClick={(event) => {
                                    event.preventDefault();
                                    goToNamed(row.named);
                                  }}
                                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[14px] px-3 text-start text-body-sm text-[var(--ink)] no-underline hover:bg-[var(--cream-2)] aria-selected:bg-[var(--cream-2)] max-[640px]:px-0"
                                >
                                  <span className="min-w-0 truncate">{row.named.label}</span>
                                  <ForwardArrow />
                                </LocaleLink>
                              </li>
                            ))}
                        </ul>
                      </div>
                    );
                  })
                : null}
              <p className="m-0 px-[18px] pt-4 pb-2 text-caption tracking-[0.08em] text-[var(--ink-2)] capitalize" hidden={!hasQuery || hits.length === 0}>
                {reading?.relaxed && reading.unmatchedWords.length
                  ? t("search.relaxedShort", { words: reading.unmatchedWords.join(" ") })
                  : t("search.drop.results")}
              </p>
              <ul className="m-0 list-none px-2 pt-1 pb-3 max-[640px]:px-4" role="group" aria-label={t("search.drop.results")}>
                {hits.map((product, index) => {
                  return (
                  <li key={product.id} role="presentation" className="max-[640px]:border-b max-[640px]:border-[var(--line)] max-[640px]:last:border-b-0">
                    <LocaleLink
                      id={`ai-search-hit-${product.id}`}
                      className="flex items-center gap-3.5 rounded-[14px] px-3 py-2.5 text-start text-inherit no-underline transition-colors hover:bg-[var(--cream-2)] aria-selected:bg-[var(--cream-2)] max-[640px]:rounded-none max-[640px]:px-0 max-[640px]:py-3.5 max-[640px]:hover:bg-transparent"
                      href={`/products/${product.slug}`}
                      role="option"
                      aria-selected={extraCount + index === activeIndex}
                      onMouseEnter={() => setActiveIndex(extraCount + index)}
                      onClick={(event) => {
                        // A plain click goes through the search (it counts the pick); new tab and the like stay links.
                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                        event.preventDefault();
                        goToHit(index);
                      }}
                    >
                      {product.imageUrl ? (
                        <MediaImage className="size-[52px] shrink-0 object-contain max-[640px]:size-16" src={product.imageUrl} alt="" width={64} height={64} />
                      ) : (
                        <span className={`block size-[52px] shrink-0 ${photoCorner} bg-[var(--cream-2)] max-[640px]:size-16`} aria-hidden="true" />
                      )}
                      {/* Name, then its line, then the price on a line of its own: a long line never hides
                          the price (UAE-G847). */}
                      <span className="min-w-0 flex-1">
                        <span className="block text-body font-medium text-[var(--ink)] max-[640px]:text-label max-[640px]:tracking-[0.06em] max-[640px]:capitalize">{titleWords(product.title)}</span>
                        {/* Its type and size ("EDP - 75ML"), as the shop writes it; never the short
                            description (cut off on a phone) or the stock code. */}
                        {product.formatLabel ? (
                          <span className="mt-0.5 block text-label text-[var(--ink-2)]">{product.formatLabel}</span>
                        ) : null}
                        {product.price != null ? (
                          <span className="mt-0.5 block text-label font-medium text-[var(--ink)]">
                            <ShopperPrice product={product} nowClassName="" />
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
              </div>
              {hasQuery && hits.length ? (
                <div className="border-t border-[var(--line)] px-2 py-2">
                  <button
                    type="button"
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-0 bg-transparent px-3 text-start text-body-sm font-semibold text-[var(--ink)] hover:bg-[var(--cream-2)]"
                    onClick={() => goToResults()}
                  >
                    {search.total > hits.length ? t("search.drop.allResultsCount", { count: search.total }) : t("search.drop.allResults")}
                  </button>
                </div>
              ) : null}
              {/* The typed query's answer is on its way: placeholder rows, never "no matches" (UAE-G830). */}
              {searching && hits.length === 0 ? (
                <div className="px-2 pb-3" role="status" aria-live="polite">
                  <span className="sr-only">{t("search.searching")}</span>
                  {[0, 1, 2].map((row) => (
                    <div key={row} className="flex items-center gap-3 px-2.5 py-2" aria-hidden="true">
                      <span className={`block size-[52px] shrink-0 loading-shape ${photoCorner}`} />
                      <span className="grid flex-1 gap-1.5">
                        <span className="block h-3.5 w-2/3 loading-shape rounded" />
                        <span className="block h-3 w-1/3 loading-shape rounded" />
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
              <p className="m-0 px-[18px] pt-2 pb-[18px] text-body-sm text-[var(--ink-2)]" role="status" hidden={!hasQuery || !(noMatches || failed)}>
                {failed ? t("search.unreachable") : extraCount ? t("search.drop.noProductsTry") : t("search.overlay.empty")}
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
  onRecent,
  onLeave,
}: {
  recents: string[];
  /** The newest products, as the desktop search's "New in" shows them. */
  newest: ProductSummary[];
  onRecent: (query: string) => void;
  onLeave: () => void;
}) {
  const t = useShopCopy();
  const shortcuts = useSearchShortcuts();
  const kicker = "m-0 px-[18px] pt-4 pb-1 text-caption tracking-[0.08em] text-[var(--ink-2)] capitalize";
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
          {shortcuts.map((item) => (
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
                  {/* No photo: the empty tile, so the names stay in line. */}
                  <span className={`${productTile} aspect-[4/5]`}>
                    {product.imageUrl ? <SizedImage width={120} src={product.imageUrl} alt="" height={150} /> : null}
                  </span>
                  <span className="line-clamp-2">{titleWords(product.title)}</span>
                  {product.price != null ? (
                    <span className="font-semibold">
                      <ShopperPrice product={product} nowClassName="" />
                    </span>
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
