"use client";

import { SkeletonBlock } from "@/components/ui/Skeleton";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { getBrand } from "@/lib/brand";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { MediaImage } from "@/components/ui/MediaImage";
import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { CardRating } from "@/features/catalog/components/CardRating";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useProductDisplayPrice, useProductOffer } from "@/features/promotions/hooks/useProductDisplayPrice";
import { offerLineForCard } from "@/features/promotions/types/discovery";
import { trackSuggestionPick, useHeaderSearch } from "@/features/search/hooks/useHeaderSearch";
import { groupSearchNamed, searchNamedHref, type SearchNamed } from "@/features/search/api/searchReading";
import { SearchSuggestionText } from "@/features/search/components/SearchSuggestionText";
import { useNewLaunchesPreview } from "@/features/search/hooks/useNewLaunchesPreview";
import { clearRecentSearches, readRecentSearches } from "@/features/search/utils/recentSearches";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Price, SearchClearButton, cx } from "../../ui";
import { CloseIcon, tintValue } from "../../ui/shared";
import { SearchIcon } from "../shared/icons";
import { SapilLink } from "../shared/SapilLink";
import { toSapilCardModel, useCardFactWords } from "../product";
import { matchShopLinks, searchShopLinks, type SearchShopLink } from "./searchShopLinks";
import type { MenuItem } from "./shellData";

/** Live results asked for while typing (the sheet shows them all; Enter or "See all" opens the rest). */
const LIMIT = 8;
const NEW_IN = 4;
/** Places offered while the field is empty, and matched while typing. */
const IDLE_LINKS = 10;
const MATCHED_LINKS = 6;

export type SapilSearchDialogProps = {
  /**
   * The market's quick links (admin: Website → Navigation, "Shop by"; the same chips as the header
   * row and the phone menu), offered while the field is empty.
   */
  quickLinks?: ReadonlyArray<SearchShopLink>;
  /** The market's header menu: its collections and pages are offered too, and matched by name as the shopper types. */
  menu?: readonly MenuItem[];
};

const KICKER = "m-0 mb-[12px] text-[12px] font-[500] tracking-[.08em] uppercase text-sapil-ink-2";
/** A small label over one group of places ("Scent families"), under a section title. */
const GROUP_LABEL = "m-0 mb-[8px] text-[13px] font-[500] text-sapil-ink-2";

type PlaceGroup = { kind: SearchNamed["kind"]; links: SearchShopLink[] };

function namedLink(item: SearchNamed): SearchShopLink {
  return { id: `named-${item.kind}-${item.key}`, label: item.label, href: searchNamedHref(item) };
}

/** At most `limit` places in all, the groups in order; an emptied group is left out. */
function capGroups(groups: readonly PlaceGroup[], limit: number): PlaceGroup[] {
  let left = limit;
  return groups
    .map((group) => {
      const links = group.links.slice(0, Math.max(0, left));
      left -= links.length;
      return { kind: group.kind, links };
    })
    .filter((group) => group.links.length > 0);
}

/**
 * Sapil's search, as capable as Swiss Arabian's overlay and in Sapil's own look (owner 2026-12-30:
 * "something similar for the mobile view and also laptop, in Sapil's vibe").
 *
 * - Laptops: a panel that drops under the header, as tall as the screen allows (short laptops
 *   included); its body scrolls, the search field stays.
 * - Phones and tablets: a full-screen sheet, only as tall as the part above the keyboard.
 * - Empty field: recent searches (cleared with one tap), the market's quick links and menu
 *   collections as pastel chips, and the brand's "New in".
 * - Typing: live product results (photo whole on its pastel tile, name, facts line, stars, price and
 *   offer), the shop's collections whose name matches, "See all" to the results page. While the
 *   answer for what is typed is on its way it says so, never "no results" (UAE-G830).
 * - Keyboard: arrows move through the results (combobox + listbox), Enter opens the picked one or the
 *   results page, Escape and Back close. Opening a result remembers the search.
 */
export function SapilSearchDialog({ quickLinks = [], menu = [] }: SapilSearchDialogProps) {
  const t = useSapilCopy();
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
    searching: answerPending,
    noMatches,
    failed,
    goToResults,
    goToHit,
    completions,
    named,
    reading,
  } = useHeaderSearch({ limit: LIMIT });
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const typed = query.trim();

  // Read each time the sheet opens, so a search made a moment ago is offered (browser only).
  const [recents, setRecents] = useState<string[]>([]);
  const [recentsOpen, setRecentsOpen] = useState(false);
  if (recentsOpen !== open) {
    setRecentsOpen(open);
    setRecents(open ? readRecentSearches() : []);
  }
  const newest = useNewLaunchesPreview(open, NEW_IN);
  const newInHref = `/collections/${getBrand().catalog.newInCollection}`;
  const places = useMemo(() => searchShopLinks(quickLinks, menu), [quickLinks, menu]);
  // What the words name, from the shop's search (collections, scent families, notes: SEARCH-ENT),
  // grouped by kind; the market's own menu places whose name matches join the collections. Each place
  // once; the kind is said once per group (owner 2026-12-31).
  const placeGroups = useMemo(() => {
    const seen = new Set<string>();
    const fresh = (link: SearchShopLink) => {
      const key = link.href.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    };
    const groups: PlaceGroup[] = groupSearchNamed(named).map((group) => ({
      kind: group.kind,
      links: group.items.map(namedLink).filter(fresh),
    }));
    const fromMenu = matchShopLinks(places, typed, MATCHED_LINKS).filter(fresh);
    if (fromMenu.length) {
      const collections = groups.find((group) => group.kind === "collection");
      if (collections) collections.links.push(...fromMenu);
      else groups.push({ kind: "collection", links: fromMenu });
    }
    return capGroups(groups, MATCHED_LINKS);
  }, [named, places, typed]);
  const matchedPlaces = placeGroups.flatMap((group) => group.links);
  const exploreGroups = useMemo(
    () => groupSearchNamed(reading?.explore ?? []).map((group) => ({ kind: group.kind, links: group.items.map(namedLink) })),
    [reading],
  );
  // The corrected spelling, then ways to finish the words: each opens its results.
  const queryChips = [
    ...(reading?.correctedQuery && !completions.some((c) => c.query === reading.correctedQuery)
      ? [{ query: reading.correctedQuery, corrected: true }]
      : []),
    ...completions.slice(0, 4).map((c) => ({ query: c.query, corrected: false })),
  ];

  // Laptops: the panel sits just under the header, wherever the page is scrolled (the header is
  // sticky; above it the top bar may still show). Phones: the height above the keyboard.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!open || !root) return undefined;
    const viewport = window.visualViewport;
    const apply = () => {
      const header = document.querySelector<HTMLElement>("[data-sapil-header]");
      const height = viewport?.height ?? window.innerHeight;
      // Never more than a third of the screen down: the results keep most of a short laptop.
      const bottom = header ? Math.min(Math.max(0, Math.round(header.getBoundingClientRect().bottom)), Math.round(height / 3)) : 0;
      root.style.setProperty("--search-top", `${bottom}px`);
      root.style.setProperty("--search-vvh", `${Math.round(height)}px`);
    };
    apply();
    // The page may still be settling (a smooth scroll that was running when search opened).
    const frame = requestAnimationFrame(apply);
    window.addEventListener("scroll", apply, { passive: true });
    window.addEventListener("resize", apply);
    viewport?.addEventListener("resize", apply);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
      viewport?.removeEventListener("resize", apply);
    };
  }, [open]);

  // The picked result stays in view while the arrows move through a list taller than the panel.
  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(`sapil-search-hit-${hits[activeIndex]?.id}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, hits]);

  const close = () => setOpen(false);
  // A link inside the sheet leaves it.
  const closeOnLink = (event: MouseEvent) => {
    if (!(event.target as HTMLElement).closest("a")) return;
    // A place picked for what is typed counts as a search of it (products count in `goToHit`).
    if (hasQuery) trackSuggestionPick(typed, search.total);
    close();
  };
  const total = Math.max(search.total, hits.length);
  const status = !hasQuery
    ? ""
    : answerPending
      ? t("shell.searchLoading")
      : failed
        ? t("shell.searchError")
        : noMatches
          ? t("shell.searchNoMatch", { query: typed })
          : hits.length
            ? t("shell.searchCount", { count: total })
            : "";
  const showResults = hasQuery && hits.length > 0;
  const showSkeleton = hasQuery && answerPending && hits.length === 0;
  // Nothing found, or the search could not be done: the places to start from stay offered.
  const showIdle = !hasQuery || noMatches || failed;
  // Results fill the panel's width: three columns of rows, two beside matched collections.
  const hitColumns = matchedPlaces.length
    ? "grid-cols-2 max-1100:grid-cols-1"
    : "grid-cols-3 max-1100:grid-cols-2 max-900:grid-cols-1";

  return open ? (
    <ModalDialog open onClose={close} label={t("shell.search")} initialFocus={inputRef} className="z-[200]">
      <div ref={rootRef} className="pointer-events-auto absolute inset-0">
        <div aria-hidden="true" onClick={close} className="absolute inset-0 bg-[var(--brand-overlay-scrim)]" />
        <div
          data-sapil-search=""
          className={cx(
            "absolute inset-x-0 mx-auto flex flex-col overflow-hidden bg-sapil-paper text-sapil-ink font-sapil-sans shadow-sapil-lg",
            // Laptops: a panel under the header, its bottom always on screen.
            "top-[calc(var(--search-top,0px)+8px)] w-[min(1200px,calc(100%-48px))] max-h-[calc(var(--search-vvh,100dvh)-var(--search-top,0px)-24px)] rounded-[24px]",
            // Phones and tablets: the whole screen above the keyboard.
            "max-900:top-0 max-900:w-full max-900:h-[var(--search-vvh,100dvh)] max-900:max-h-none max-900:rounded-none",
            "motion-safe:animate-sapil-pop",
          )}
        >
          <form
            role="search"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              if (activeIndex >= 0 && hits[activeIndex]) goToHit(activeIndex);
              else if (typed) goToResults();
            }}
            className="flex shrink-0 items-center gap-[12px] px-[28px] py-[14px] short:py-[10px] max-900:px-[16px] max-900:pt-[max(12px,env(safe-area-inset-top,0px))] max-900:pb-[12px]"
          >
            <SearchIcon className="w-[22px] h-[22px] flex-none max-600:hidden" />
            <input
              ref={inputRef}
              id="sapil-search-input"
              type="search"
              name="q"
              maxLength={140}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(-1);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" && hits.length) {
                  e.preventDefault();
                  setActiveIndex((i) => (i + 1) % hits.length);
                } else if (e.key === "ArrowUp" && hits.length) {
                  e.preventDefault();
                  setActiveIndex((i) => (i <= 0 ? hits.length - 1 : i - 1));
                }
              }}
              placeholder={t("shell.searchPlaceholder")}
              aria-label={t("shell.search")}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showResults}
              aria-controls="sapil-search-results"
              // Nothing is picked until the arrows pick it.
              aria-activedescendant={activeIndex >= 0 && hits[activeIndex] ? `sapil-search-hit-${hits[activeIndex].id}` : undefined}
              enterKeyHint="search"
              className="h-[44px] flex-1 min-w-0 border-0 bg-transparent text-[20px] font-[400] text-sapil-ink outline-none placeholder:text-sapil-muted max-900:text-[16px] max-600:text-[15px] [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query ? (
              <SearchClearButton
                label={t("shell.searchClear")}
                onClear={() => {
                  setQuery("");
                  setActiveIndex(-1);
                  inputRef.current?.focus();
                }}
              />
            ) : null}
            <button
              type="button"
              onClick={close}
              aria-label={t("shell.close")}
              className="grid shrink-0 place-items-center w-[44px] h-[44px] rounded-full border border-sapil-line-2 bg-sapil-white text-sapil-ink cursor-pointer [transition:background_.18s,color_.18s] hover:bg-sapil-ink hover:text-sapil-white [&_svg]:w-[20px] [&_svg]:h-[20px]"
            >
              <CloseIcon />
            </button>
          </form>

          <div
            // Scrolling the results on a phone puts the keyboard away, so the whole list is in view.
            onTouchMove={() => {
              if (document.activeElement === inputRef.current) inputRef.current?.blur();
            }}
            onClick={closeOnLink}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[28px] pt-[20px] pb-[28px] short:pt-[14px] short:pb-[20px] max-900:px-[16px] max-900:pt-[16px] max-900:pb-[max(24px,env(safe-area-inset-bottom,0px))]"
          >
            <p className="sr-only" role="status" aria-live="polite">
              {status}
            </p>
            {status && !showResults ? (
              <p className="m-0 mb-[16px] text-[14px] text-sapil-muted" aria-hidden="true">
                {status}
              </p>
            ) : null}

            {hasQuery && !showIdle ? (
              <div
                className={cx(
                  "grid gap-[40px] max-1100:gap-[28px] max-900:grid-cols-1 max-900:gap-[24px]",
                  matchedPlaces.length > 0 && "grid-cols-[minmax(0,1fr)_260px] max-1100:grid-cols-[minmax(0,1fr)_220px]",
                )}
              >
                <section aria-labelledby="sapil-search-products" className="min-w-0">
                  {queryChips.length ? (
                    <div className="mb-[20px]">
                      <h2 className={KICKER} id="sapil-search-suggestions">
                        {t("shell.searchSuggestions")}
                      </h2>
                      <div className="flex flex-wrap gap-[8px]" role="group" aria-labelledby="sapil-search-suggestions">
                        {queryChips.map((chip) => (
                          <button
                            key={chip.query}
                            type="button"
                            onClick={() => goToResults(chip.query)}
                            className="inline-flex max-w-full items-center gap-[8px] rounded-full border border-sapil-line-2 bg-sapil-white py-[8px] px-[14px] text-[14px] font-[400] text-sapil-ink cursor-pointer hover:border-sapil-ink [&>svg]:w-[14px] [&>svg]:h-[14px] [&>svg]:flex-none"
                          >
                            <SearchIcon />
                            <span className="truncate">
                              {chip.corrected ? t("shell.searchDidYouMean", { query: chip.query }) : <SearchSuggestionText text={chip.query} typed={typed} />}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <h2 className={KICKER} id="sapil-search-products">
                    {t("shell.searchProducts")}
                  </h2>
                  {reading?.relaxed && reading.unmatchedWords.length ? (
                    <p className="m-0 mb-[12px] text-[14px] text-sapil-muted">{t("shell.searchRelaxed", { words: reading.unmatchedWords.join(" ") })}</p>
                  ) : null}
                  {showSkeleton ? <HitSkeleton className={hitColumns} /> : null}
                  <ul
                    id="sapil-search-results"
                    role="listbox"
                    aria-label={t("shell.searchProducts")}
                    className={cx("m-0 grid list-none gap-x-[16px] gap-y-[8px] p-0 max-900:gap-y-0", hitColumns)}
                  >
                    {hits.map((product, index) => (
                      <SearchHit
                        key={product.id}
                        product={product}
                        active={index === activeIndex}
                        onHover={() => setActiveIndex(index)}
                        onOpen={() => goToHit(index)}
                      />
                    ))}
                  </ul>
                </section>
                {matchedPlaces.length ? (
                  <section aria-labelledby="sapil-search-places" className="min-w-0 max-900:order-first">
                    <h2 className="sr-only" id="sapil-search-places">
                      {t("shell.searchPlaces")}
                    </h2>
                    <PlaceGroups groups={placeGroups} labelClassName={KICKER} />
                  </section>
                ) : null}
              </div>
            ) : null}

            {showIdle ? (
              <div className="grid grid-cols-[minmax(0,320px)_minmax(0,1fr)] gap-[40px] max-1100:grid-cols-[minmax(0,260px)_minmax(0,1fr)] max-1100:gap-[28px] max-900:grid-cols-1 max-900:gap-[24px]" data-search-idle="">
                <div className="grid content-start gap-[24px] min-w-0">
                  {recents.length ? (
                    <section aria-labelledby="sapil-search-recent">
                      <div className="mb-[12px] flex items-baseline justify-between gap-[12px]">
                        <h2 className={cx(KICKER, "mb-0")} id="sapil-search-recent">
                          {t("shell.searchRecent")}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            clearRecentSearches();
                            setRecents([]);
                            inputRef.current?.focus();
                          }}
                          className="cursor-pointer border-0 bg-transparent p-0 text-[14px] font-[500] text-sapil-ink-2 underline underline-offset-[3px] hover:text-sapil-ink"
                        >
                          {t("shell.searchClear")}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-[8px]">
                        {recents.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => goToResults(item)}
                            className="inline-flex max-w-full items-center gap-[8px] rounded-full border border-sapil-line-2 bg-sapil-white py-[8px] px-[14px] text-[14px] font-[500] text-sapil-ink cursor-pointer hover:border-sapil-ink [&>svg]:w-[14px] [&>svg]:h-[14px] [&>svg]:flex-none"
                          >
                            <SearchIcon />
                            <bdi className="truncate">{item}</bdi>
                          </button>
                        ))}
                      </div>
                    </section>
                  ) : null}
                  {hasQuery && (queryChips.length || matchedPlaces.length) ? (
                    <section aria-labelledby="sapil-search-try">
                      <h2 className={KICKER} id="sapil-search-try">
                        {t("shell.searchSuggestions")}
                      </h2>
                      <div className="flex flex-wrap gap-[8px]">
                        {queryChips.map((chip) => (
                          <button
                            key={chip.query}
                            type="button"
                            onClick={() => goToResults(chip.query)}
                            className="inline-flex max-w-full items-center gap-[8px] rounded-full border border-sapil-line-2 bg-sapil-white py-[8px] px-[14px] text-[14px] font-[400] text-sapil-ink cursor-pointer hover:border-sapil-ink [&>svg]:w-[14px] [&>svg]:h-[14px] [&>svg]:flex-none"
                          >
                            <SearchIcon />
                            <span className="truncate">
                              {chip.corrected ? t("shell.searchDidYouMean", { query: chip.query }) : <SearchSuggestionText text={chip.query} typed={typed} />}
                            </span>
                          </button>
                        ))}
                      </div>
                      {matchedPlaces.length ? (
                        <div className="mt-[16px]">
                          <PlaceGroups groups={placeGroups} labelClassName={GROUP_LABEL} />
                        </div>
                      ) : null}
                    </section>
                  ) : null}
                  {hasQuery && exploreGroups.length ? (
                    <section aria-labelledby="sapil-search-explore">
                      <h2 className={KICKER} id="sapil-search-explore">
                        {t("shell.searchExplore")}
                      </h2>
                      <PlaceGroups groups={exploreGroups} labelClassName={GROUP_LABEL} />
                    </section>
                  ) : null}
                  {places.length ? (
                    <section aria-labelledby="sapil-search-popular">
                      <h2 className={KICKER} id="sapil-search-popular">
                        {t("shell.searchPopular")}
                      </h2>
                      <PlaceChips links={places.slice(0, IDLE_LINKS)} />
                    </section>
                  ) : null}
                  {!hasQuery ? <p className="m-0 text-[14px] text-sapil-muted max-900:hidden">{t("shell.searchHint")}</p> : null}
                </div>
                {newest.length ? (
                  <section aria-labelledby="sapil-search-new" className="min-w-0">
                    <div className="mb-[12px] flex items-baseline justify-between gap-[12px]">
                      <h2 className={cx(KICKER, "mb-0")} id="sapil-search-new">
                        {t("shell.searchNewIn")}
                      </h2>
                      <SapilLink href={newInHref} className="text-[14px] font-[500] text-sapil-ink underline underline-offset-[3px]">
                        {t("shell.searchSeeAll")}
                      </SapilLink>
                    </div>
                    <ul className="m-0 grid list-none grid-cols-4 gap-[16px] p-0 max-1100:grid-cols-2 max-1100:gap-y-[8px] max-900:grid-cols-1 max-900:gap-y-0">
                      {newest.map((product) => (
                        <NewInTile key={product.id} product={product} />
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>
            ) : null}
          </div>
          {showResults ? (
            // Always in view, however short the screen: what was found and the way to all of it.
            <div className="flex shrink-0 items-center justify-between gap-[16px] px-[28px] py-[12px] short:py-[8px] max-900:px-[16px] max-900:pb-[max(12px,env(safe-area-inset-bottom,0px))]">
              <p className="m-0 min-w-0 text-[14px] text-sapil-muted max-600:hidden" aria-hidden="true">
                {status}
              </p>
              <button
                type="button"
                onClick={() => goToResults()}
                className="inline-flex h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-sapil-ink bg-sapil-ink px-[24px] text-[14px] font-[500] text-sapil-white [transition:background_.18s,color_.18s] hover:bg-sapil-white hover:text-sapil-ink short:h-[40px] max-600:w-full"
              >
                {t("shell.searchSeeAllCount", { count: total })}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </ModalDialog>
  ) : null;
}

/** The shop's places as pastel chips (a sale chip outlined in the sale colour, as in the header row). */
function PlaceChips({ links }: { links: readonly SearchShopLink[] }) {
  return (
    <div className="flex flex-wrap gap-[8px]">
      {links.map((link, index) => (
        <SapilLink
          key={link.id}
          href={link.href}
          style={link.sale ? undefined : { background: tintValue(link.color ?? CHIP_TINTS[index % CHIP_TINTS.length]) }}
          className={cx(
            "inline-block max-w-full truncate rounded-full py-[9px] px-[16px] text-[14px] font-[500] text-sapil-ink no-underline transition-transform motion-safe:hover:-translate-y-px",
            link.sale && "border border-sapil-line-2 bg-sapil-white text-sapil-sale",
          )}
        >
          {link.label}
        </SapilLink>
      ))}
    </div>
  );
}

/** Places grouped by kind: one small label per group ("Collections"), chips with the name only. */
function PlaceGroups({ groups, labelClassName }: { groups: readonly PlaceGroup[]; labelClassName: string }) {
  const t = useSapilCopy();
  const kindKey = { collection: "shell.searchKindCollection", family: "shell.searchKindFamily", note: "shell.searchKindNote" } as const;
  return (
    <div className="grid gap-[16px]">
      {groups.map((group) => {
        const label = t(kindKey[group.kind], { count: group.links.length });
        return (
          <div key={group.kind} role="group" aria-label={label}>
            <p className={labelClassName} aria-hidden="true">
              {label}
            </p>
            <PlaceChips links={group.links} />
          </div>
        );
      })}
    </div>
  );
}

/** Menu places have no chip colour of their own: the header row's pastels, in its order. */
const CHIP_TINTS = ["peach", "sky", "lilac", "butter", "mint", "sage", "sand", "lime"] as const;

/** The product's facts, price and photo, as its card shows them. */
function useHitModel(product: ProductSummary) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const price = useProductDisplayPrice(product);
  const model = useMemo(() => toSapilCardModel(product, t, locale, price), [product, t, locale, price]);
  const facts = useCardFactWords(product);
  const offer = offerLineForCard(useProductOffer(product.id), product.markdown ?? null);
  return { model, facts, offer };
}

/** The product's photo, whole, on its pastel tile (never zoomed or cropped). */
function HitPhoto({ product, name, image, tile, size }: { product: ProductSummary; name: string; image: string | null; tile: string; size: string }) {
  const t = useSapilCopy();
  const [failed, setFailed] = useState(false);
  return (
    <span className={cx("relative block shrink-0 overflow-hidden rounded-[14px]", size)} style={{ background: tintValue(tile) }}>
      {image && !failed ? (
        <MediaImage
          key={product.id}
          src={image}
          alt={t("product.imageAlt", { name })}
          fill
          sizes="96px"
          loading="lazy"
          onError={() => setFailed(true)}
          className="!object-contain p-[10%]"
        />
      ) : null}
    </span>
  );
}

/** One live result: photo, name, facts line with stars, price and offer. A link (open in a new tab works too). */
function SearchHit({ product, active, onHover, onOpen }: { product: ProductSummary; active: boolean; onHover: () => void; onOpen: () => void }) {
  const t = useSapilCopy();
  const { model, facts, offer } = useHitModel(product);
  return (
    <li role="presentation">
      <SapilLink
        id={`sapil-search-hit-${product.id}`}
        href={model.href}
        role="option"
        aria-selected={active}
        onMouseEnter={onHover}
        onClick={(event) => {
          // A plain click goes through the search (it remembers the query); new tab and the like stay links.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          onOpen();
        }}
        className="flex items-center gap-[14px] rounded-[18px] p-[8px] text-start text-sapil-ink no-underline [transition:background_.15s] hover:bg-sapil-white aria-selected:bg-sapil-white max-900:rounded-none max-900:px-0 max-900:py-[12px] max-900:hover:bg-transparent max-900:aria-selected:bg-transparent"
      >
        <HitPhoto product={product} name={model.name} image={model.image} tile={model.tile} size="w-[80px] h-[96px] short:w-[64px] short:h-[76px] max-900:w-[68px] max-900:h-[84px]" />
        <span className="min-w-0 flex-1">
          {facts.length || (product.rating && product.rating.count > 0) ? (
            <span className="mb-[4px] flex items-center gap-[8px] text-[12px] text-sapil-muted">
              {facts.length ? (
                <span className="min-w-0 truncate uppercase tracking-[.06em]">
                  {facts.map((word, i) => (
                    <span key={word}>
                      {i ? " · " : null}
                      <bdi>{word}</bdi>
                    </span>
                  ))}
                </span>
              ) : null}
              <CardRating rating={product.rating} />
            </span>
          ) : null}
          <span className="block truncate text-[14px] font-[500] leading-[1.3]">{model.name}</span>
          <span className="mt-[4px] flex flex-wrap items-center gap-x-[10px] gap-y-[4px]">
            <Price
              className="text-[14px]"
              value={model.pricePending ? <PendingPrice text={model.price} /> : model.price}
              was={model.was}
              wasLabel={t("product.was")}
            />
            {model.outOfStock ? (
              <span className="text-[12px] text-sapil-muted">{t("product.outOfStock")}</span>
            ) : offer?.badge ? (
              <span title={offer.title ?? offer.badge} className="max-w-full truncate rounded-full bg-sapil-accent px-[10px] py-[2px] text-[12px] font-[500] leading-[1.4] text-sapil-white">
                <bdi>{offer.badge}</bdi>
              </span>
            ) : null}
          </span>
        </span>
      </SapilLink>
    </li>
  );
}

/** A "New in" product: a small tile with the photo whole, its name and price. */
function NewInTile({ product }: { product: ProductSummary }) {
  const t = useSapilCopy();
  const { model, facts } = useHitModel(product);
  return (
    <li className="min-w-0">
      <SapilLink
        href={model.href}
        className="group flex flex-col gap-[10px] text-sapil-ink no-underline max-1100:flex-row max-1100:items-center max-1100:gap-[14px] max-1100:rounded-[18px] max-1100:p-[8px] max-1100:hover:bg-sapil-white max-900:rounded-none max-900:px-0 max-900:py-[12px] max-900:hover:bg-transparent"
      >
        <HitPhoto
          product={product}
          name={model.name}
          image={model.image}
          tile={model.tile}
          size="w-full aspect-[1/1] max-h-[200px] short:max-h-[150px] low:max-h-[120px] max-1100:w-[80px] max-1100:h-[96px] max-1100:aspect-auto max-900:w-[68px] max-900:h-[84px]"
        />
        <span className="min-w-0 flex-1">
          {facts.length ? (
            <span className="mb-[2px] block truncate text-[12px] uppercase tracking-[.06em] text-sapil-muted">
              {facts.map((word, i) => (
                <span key={word}>
                  {i ? " · " : null}
                  <bdi>{word}</bdi>
                </span>
              ))}
            </span>
          ) : null}
          <span className="block truncate text-[14px] font-[500] leading-[1.3] group-hover:underline group-hover:underline-offset-[3px]">{model.name}</span>
          <Price
            className="mt-[2px] block text-[14px]"
            value={model.pricePending ? <PendingPrice text={model.price} /> : model.price}
            was={model.was}
            wasLabel={t("product.was")}
          />
        </span>
      </SapilLink>
    </li>
  );
}

/** Placeholder rows while the first answer for what is typed is on its way. */
function HitSkeleton({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={cx("grid gap-x-[16px] gap-y-[8px]", className)}>
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <div key={row} className="flex items-center gap-[14px] p-[8px] max-900:px-0">
          <SkeletonBlock className="w-[80px] h-[96px] shrink-0 !rounded-[14px] short:w-[64px] short:h-[76px] max-900:w-[68px] max-900:h-[84px]" />
          <span className="grid flex-1 gap-[8px]">
            <SkeletonBlock className="h-[12px] w-1/3 !rounded-[4px]" />
            <SkeletonBlock className="h-[14px] w-2/3 !rounded-[4px]" />
            <SkeletonBlock className="h-[14px] w-1/4 !rounded-[4px]" />
          </span>
        </div>
      ))}
    </div>
  );
}
