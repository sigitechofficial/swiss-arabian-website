"use client";

import { ModalDialog } from "@/components/ui/ModalDialog";
import { useMemo, useRef } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AnimatePresence, m, type Variants } from "framer-motion";
import { useHeaderSearch } from "@/features/search/hooks/useHeaderSearch";
import { formatMoney } from "@/lib/format/money";
import { visuallyHidden } from "@/styles/siteChrome";
import { MediaImage } from "@/components/ui/MediaImage";
import { ForwardArrow } from "@/components/ui/ForwardArrow";
import { SEARCH_IDLE_SHORTCUTS } from "@/features/search/constants";
import { readRecentSearches } from "@/features/search/utils/recentSearches";

// Same eased, no-slam entrance language as the mega menu (`SiteHeader`'s
// `megaPanelVariants`) — scrim fades while the dock scales/drops in from a
// touch above rest, so the whole thing feels like one smooth reveal rather
// than a hard cut.
const scrimVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.16, ease: [0.22, 0.61, 0.36, 1] } },
  exit: { opacity: 0, transition: { duration: 0.12, ease: [0.4, 0, 1, 1] } },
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
  exit: {
    opacity: 0,
    x: "-50%",
    y: -8,
    scale: 0.985,
    transition: { duration: 0.14, ease: [0.4, 0, 1, 1] },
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


  return (
    <AnimatePresence>
      {open ? (
        // One modal dialog (UAE-G373): focus starts in the search field and stays in the overlay,
        // the page behind is inert, Escape closes. It stays rendered while its exit animation runs.
        <ModalDialog open onClose={() => setOpen(false)} label={t("nav.search")} initialFocus={inputRef} className="z-[200]">
        <div id="ai-search" className="pointer-events-auto absolute inset-0">
          <m.div
            className="absolute inset-0 bg-[rgba(24,20,17,0.45)] backdrop-blur-[3px]"
            variants={scrimVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => setOpen(false)}
          />
          <m.div
            className="absolute top-[88px] left-1/2 flex w-[min(720px,calc(100%-32px))] flex-col gap-2.5 will-change-transform max-[640px]:top-16 max-[640px]:w-[calc(100%-20px)]"
            variants={dockVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <form
              className="flex h-14 items-center gap-1.5 rounded-full border border-white/12 bg-[var(--ink)] p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.28)]"
              autoComplete="off"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                goToResults();
              }}
            >
              <button
                type="button"
                className="flex size-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-white/8 text-[var(--white)] hover:bg-white/16 [&_svg]:size-3.5"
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
                aria-activedescendant={hits[activeIndex] ? `ai-search-hit-${hits[activeIndex].id}` : undefined}
                className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 font-[inherit] text-body text-[var(--white)] outline-none placeholder:text-white/50 [&::-webkit-search-cancel-button]:hidden"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    if (!hits.length) return;
                    setActiveIndex((i) => (i + 1) % hits.length);
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    if (!hits.length) return;
                    setActiveIndex((i) => (i - 1 + hits.length) % hits.length);
                  } else if (e.key === "Enter" && hasQuery && hits.length && !e.metaKey && !e.ctrlKey) {
                    if (document.activeElement === inputRef.current && hits[activeIndex]) {
                      e.preventDefault();
                      goToHit(activeIndex);
                    }
                  }
                }}
              />
              <button type="submit" className="flex size-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--copper)] text-[var(--white)] hover:bg-[var(--copper-deep)] [&_svg]:size-3.5" aria-label={t("nav.search")}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </button>
            </form>

            <div className="max-h-[min(62vh,480px)] overflow-y-auto rounded-[20px] border border-[var(--line)] bg-[var(--white)] shadow-[0_16px_48px_rgba(0,0,0,0.14)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {/* An empty field offers the shopper's recent searches and popular ones (UAE-G847). */}
              {hasQuery ? null : <SearchIdle recents={recents} onRecent={(q) => goToResults(q)} onLeave={() => setOpen(false)} />}
              <p className="m-0 px-[18px] pt-4 pb-2 text-caption tracking-[0.08em] text-[var(--ink-2)] uppercase" hidden={!hasQuery || hits.length === 0}>
                {t("search.overlay.suggestions")}
              </p>
              <ul className="m-0 list-none px-2 pt-1 pb-3" id="ai-search-results" role="listbox">
                {hits.map((product, index) => (
                  <li key={product.id} role="presentation">
                    <LocaleLink
                      id={`ai-search-hit-${product.id}`}
                      className="flex items-center gap-3.5 rounded-[14px] px-3 py-2.5 text-start text-inherit no-underline transition-colors hover:bg-[var(--cream-2)] aria-selected:bg-[var(--cream-2)]"
                      href={`/products/${product.slug}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => setOpen(false)}
                    >
                      {product.imageUrl ? (
                        <MediaImage className="size-[52px] shrink-0 rounded-[10px] bg-[var(--sand)] object-contain" src={product.imageUrl} alt="" width={52} height={52} />
                      ) : (
                        <span className="block size-[52px] shrink-0 rounded-[10px] bg-[#efeae2]" aria-hidden="true" />
                      )}
                      {/* Name, then its line, then the price on a line of its own: a long line never hides
                          the price (UAE-G847). */}
                      <span className="min-w-0">
                        <span className="block text-body font-semibold text-[var(--ink)]">{product.title}</span>
                        {product.subtitle ? (
                          // Its own direction, so an English line on an Arabic page is cut at its end, not its
                          // start; still aligned with the row.
                          <span dir="auto" className="mt-0.5 block truncate text-label text-[var(--ink-2)] [text-align:match-parent]">
                            {product.subtitle}
                          </span>
                        ) : null}
                        {product.price != null ? (
                          <span className="mt-0.5 block text-label font-semibold text-[var(--ink)]">
                            {formatMoney(product.price, product.currency)}
                          </span>
                        ) : null}
                      </span>
                    </LocaleLink>
                  </li>
                ))}
              </ul>
              {hasQuery && hits.length ? (
                <div className="border-t border-[var(--line)] px-2 py-2">
                  <button
                    type="button"
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-0 bg-transparent px-3 text-start text-body-sm font-semibold text-[var(--ink)] hover:bg-[var(--cream-2)]"
                    onClick={() => goToResults()}
                  >
                    {t("search.drop.allResults")}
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
    </AnimatePresence>
  );
}

/** The empty field: recent searches (run again on tap) and the shop's popular ones. */
function SearchIdle({
  recents,
  onRecent,
  onLeave,
}: {
  recents: string[];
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
    </>
  );
}
