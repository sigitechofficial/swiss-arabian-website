"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { getBrand } from "@/lib/brand";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { productTile } from "@/styles/productCard";
import { usePathname, useRouter } from "next/navigation";
import { localizeHref } from "@/lib/i18n/localePath";
import { SEARCH_MIN_QUERY_LENGTH } from "@/features/search";
import { useSearchSuggest } from "@/features/search/hooks/useSearchSuggest";
import { trackSuggestionPick } from "@/features/search/hooks/useHeaderSearch";
import { searchNamedHref, shopByNamed, type SearchNamed } from "@/features/search/api/searchReading";
import { SearchSuggestionText } from "@/features/search/components/SearchSuggestionText";
import { useNewLaunchesPreview } from "@/features/search/hooks/useNewLaunchesPreview";
import { useRecentSearches } from "@/features/search/hooks/useRecentSearches";
import { useSearchShortcuts } from "@/features/search/hooks/useSearchShortcuts";
import type { ProductSummary } from "@/features/catalog/types/product";
import {
  navSearch,
  navSearchDrop,
  navSearchDropActive,
  navSearchDropAll,
  navSearchDropBlock,
  navSearchDropCards,
  navSearchDropEmpty,
  navSearchDropHits,
  navSearchDropKicker,
  navSearchDropGroupLabel,
  navSearchDropShopBy,
  navSearchDropChips,
  navSearchDropChip,
  navSearchDropChipActive,
  navSearchDropMeta,
  navSearchDropName,
  navSearchDropNewHead,
  navSearchDropQueries,
  navSearchDropScroll,
  navSearchDropThumb,
  navSearchField,
  navSearchMinimal,
  visuallyHidden,
} from "@/styles/siteChrome";
import { SizedImage } from "@/components/ui/SizedImage";

function SearchGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function ChevronGlyph() {
  return (
    <svg
      viewBox="0 0 12 12"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
      className="rtl:-scale-x-100"
    >
      <path d="M4.5 2.5 8 6 4.5 9.5" />
    </svg>
  );
}

function ProductRow({
  product,
  id,
  active,
  onHover,
  onPick,
}: {
  product: ProductSummary;
  id: string;
  active: boolean;
  onHover: () => void;
  onPick: () => void;
}) {
  return (
    <li role="presentation">
      <LocaleLink
        href={`/products/${product.slug}`}
        onClick={onPick}
        id={id}
        role="option"
        aria-selected={active}
        onMouseEnter={onHover}
        className={active ? navSearchDropActive : undefined}
      >
        <span className={navSearchDropThumb} aria-hidden="true">
          {product.imageUrl ? (
            <SizedImage
              width={44}
              src={product.imageUrl}
              alt=""
              height={44}
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.visibility = "hidden";
              }}
            />
          ) : null}
        </span>
        <span className="min-w-0">
          <span className={navSearchDropName}>{titleWords(product.title)}</span>
          {/* Its type and size ("EDP - 75ML"): two bottles of one name are told apart. */}
          {product.formatLabel ? <span className={navSearchDropMeta}><bdi>{product.formatLabel}</bdi></span> : null}
        </span>
        <ChevronGlyph />
      </LocaleLink>
    </li>
  );
}

/** Products shown while typing: the best four, with picture, size and price (owner 2026-12-31). */
const LIVE_PRODUCTS = 4;
/** The corrected spelling and ways to finish the words: three rows at most. */
const MAX_QUERY_ROWS = 3;

/** One pickable row of the panel, in the order the arrow keys move through them. */
type DropOption =
  | { kind: "query"; id: string; query: string }
  | { kind: "named"; id: string; named: SearchNamed }
  | { kind: "product"; id: string; product: ProductSummary; position: number };

export function NavbarSearchDropdown({
  placeholder: placeholderProp,
}: {
  placeholder?: string;
} = {}) {
  const t = useShopCopy();
  const placeholder = placeholderProp ?? t("nav.searchFragrances");
  const rootRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const [dropMaxHeight, setDropMaxHeight] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { items: recents, remember } = useRecentSearches();

  const trimmed = query.trim();
  const isIdle = trimmed.length < SEARCH_MIN_QUERY_LENGTH;
  const suggest = useSearchSuggest(query, { limit: LIVE_PRODUCTS, enabled: open });
  const hits = suggest.data?.products ?? [];
  const total = Math.max(suggest.data?.total ?? 0, hits.length);
  const reading = suggest.data?.reading ?? null;
  const completions = suggest.data?.completions ?? [];
  const named = reading?.named ?? [];
  const newest = useNewLaunchesPreview(open);
  const shortcuts = useSearchShortcuts();
  const [activeIndex, setActiveIndex] = useState(-1);

  // The rows the arrow keys move through, in the order shown (owner 2026-12-31): the corrected
  // spelling and ways to finish the words (three rows at most), the products, then one "Shop by" row
  // of the families, collections and notes the words name.
  const queryOptions = [
    ...(reading?.correctedQuery && !completions.some((c) => c.query === reading.correctedQuery)
      ? [{ kind: "query" as const, id: "nav-search-q-corrected", query: reading.correctedQuery }]
      : []),
    ...completions.map((c, i) => ({ kind: "query" as const, id: `nav-search-q-${i}`, query: c.query })),
  ].slice(0, MAX_QUERY_ROWS);
  const options: DropOption[] = isIdle
    ? []
    : [
        ...queryOptions,
        ...hits.slice(0, LIVE_PRODUCTS).map((product, i) => ({ kind: "product" as const, id: `nav-search-p-${product.id}`, product, position: i + 1 })),
        ...shopByNamed(named).map((n) => ({ kind: "named" as const, id: `nav-search-n-${n.kind}-${n.key}`, named: n })),
      ];
  const active = activeIndex >= 0 ? options[activeIndex] : undefined;
  const queries = options.filter((o): o is Extract<DropOption, { kind: "query" }> => o.kind === "query");
  const places = options.filter((o): o is Extract<DropOption, { kind: "named" }> => o.kind === "named");

  // A new text starts with nothing picked (adjusted while rendering, not in an effect).
  const [pickedFor, setPickedFor] = useState(trimmed);
  if (pickedFor !== trimmed) {
    setPickedFor(trimmed);
    setActiveIndex(-1);
  }

  const close = () => {
    setOpen(false);
    inputRef.current?.blur();
  };

  function goToSearch(nextQuery: string) {
    const q = nextQuery.trim();
    if (q.length < SEARCH_MIN_QUERY_LENGTH) return;
    remember(q);
    close();
    router.push(localizeHref(`/search?q=${encodeURIComponent(q)}`, pathname));
  }

  function submit() {
    goToSearch(trimmed);
  }

  function pick(option: DropOption) {
    if (option.kind === "query") {
      goToSearch(option.query);
      return;
    }
    remember(trimmed);
    if (option.kind === "product") trackSuggestionPick(trimmed, total, { item: option.product, position: option.position });
    else trackSuggestionPick(trimmed, total);
    close();
    router.push(
      localizeHref(option.kind === "named" ? searchNamedHref(option.named) : `/products/${option.product.slug}`, pathname),
    );
  }

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // The panel never runs past the bottom of the screen: it scrolls inside the room left below it,
  // measured again when the window, the page or the panel's content moves.
  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      const top = dropRef.current?.getBoundingClientRect().top;
      if (top == null) return;
      const viewport = window.visualViewport?.height ?? window.innerHeight;
      setDropMaxHeight(Math.max(160, Math.floor(viewport - top - 16)));
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("scroll", fit, { passive: true });
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("scroll", fit);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, [open]);

  const idleKicker = recents.length
    ? t("search.drop.recent")
    : t("search.drop.popular");

  return (
    <div
      className={`${navSearch} ${navSearchMinimal}`}
      data-nav-search
      // Tab past the panel closes it. No new focus (a click on plain page) is the outside click's job.
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      ref={rootRef}
    >
      <label
        className={navSearchField}
        data-search-field
        htmlFor="nav-search-input"
      >
        <SearchGlyph />
        <span className={visuallyHidden}>{t("nav.searchFragrances")}</span>
        <input
          id="nav-search-input"
          ref={inputRef}
          type="search"
          placeholder={placeholder}
          autoComplete="off"
          value={query}
          // ARIA 1.2 combobox: the field opens a suggestions dialog.
          role="combobox"
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-expanded={open && !isIdle}
          aria-controls={isIdle ? "nav-search-drop" : "nav-search-listbox"}
          aria-activedescendant={active?.id}
          enterKeyHint="search"
          maxLength={140}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && options.length) {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((i) => (i + 1) % options.length);
            } else if (event.key === "ArrowUp" && options.length) {
              event.preventDefault();
              setActiveIndex((i) => (i <= 0 ? options.length - 1 : i - 1));
            } else if (event.key === "Enter") {
              event.preventDefault();
              if (active) pick(active);
              else submit();
            }
          }}
        />
      </label>

      {open ? (
        <div
          className={navSearchDrop}
          id="nav-search-drop"
          role="dialog"
          aria-label={t("search.drop.suggestions")}
          ref={dropRef}
        >
          <div
            className={navSearchDropScroll}
            data-search-drop-scroll
            style={dropMaxHeight ? { maxHeight: dropMaxHeight } : undefined}
          >
            <div className={navSearchDropBlock}>
              <p className={navSearchDropKicker}>
                {isIdle ? idleKicker : t("search.drop.results")}
              </p>
              {isIdle ? (
                recents.length ? (
                  <ul className={navSearchDropQueries} role="list">
                    {recents.map((item) => (
                      <li key={item}>
                        <button type="button" onClick={() => goToSearch(item)}>
                          <span>{item}</span>
                          <ChevronGlyph />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ul className={navSearchDropQueries} role="list">
                    {shortcuts.map((item) => (
                      <li key={item.href}>
                        <LocaleLink href={item.href} onClick={close}>
                          <span>{t(item.label)}</span>
                          <ChevronGlyph />
                        </LocaleLink>
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <div role="listbox" id="nav-search-listbox" aria-label={t("search.drop.suggestions")}>
                  {queries.length ? (
                    <ul className={navSearchDropQueries} role="group" aria-label={t("search.drop.suggestions")}>
                      {queries.map((option) => (
                        <li key={option.id} role="presentation">
                          <button
                            type="button"
                            id={option.id}
                            role="option"
                            aria-selected={active?.id === option.id}
                            className={active?.id === option.id ? navSearchDropActive : undefined}
                            onMouseEnter={() => setActiveIndex(options.indexOf(option))}
                            onClick={() => pick(option)}
                          >
                            <span className="min-w-0 truncate">
                              {option.id === "nav-search-q-corrected" ? (
                                t("search.didYouMean", { query: option.query })
                              ) : (
                                <SearchSuggestionText text={option.query} typed={trimmed} />
                              )}
                            </span>
                            <ChevronGlyph />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {hits.length ? (
                    <>
                      {reading?.relaxed && reading.unmatchedWords.length ? (
                        <p className={navSearchDropEmpty}>{t("search.relaxedShort", { words: reading.unmatchedWords.join(" ") })}</p>
                      ) : null}
                      <ul className={navSearchDropHits} role="group" aria-label={t("search.drop.results")}>
                        {options.map((option) =>
                          option.kind === "product" ? (
                            <ProductRow
                              key={option.id}
                              id={option.id}
                              product={option.product}
                              active={active?.id === option.id}
                              onHover={() => setActiveIndex(options.indexOf(option))}
                              onPick={() => {
                                remember(trimmed);
                                trackSuggestionPick(trimmed, total, { item: option.product, position: option.position });
                                close();
                              }}
                            />
                          ) : null,
                        )}
                      </ul>
                    </>
                  ) : (
                    // "No matches" only once the server answered exactly what is typed.
                    <p className={navSearchDropEmpty} role="status">
                      {suggest.isSettled
                        ? queries.length || places.length
                          ? t("search.drop.noProductsTry")
                          : t("search.drop.empty")
                        : suggest.isError
                          ? t("search.unreachable")
                          : t("search.searching")}
                    </p>
                  )}
                  {places.length ? (
                    <div className={navSearchDropShopBy}>
                      <p className={navSearchDropGroupLabel} aria-hidden="true">
                        {t("search.drop.shopBy")}
                      </p>
                      <ul className={navSearchDropChips} role="group" aria-label={t("search.drop.shopBy")}>
                        {places.map((option) => (
                          <li key={option.id} role="presentation">
                            <LocaleLink
                              href={searchNamedHref(option.named)}
                              id={option.id}
                              role="option"
                              aria-selected={active?.id === option.id}
                              className={active?.id === option.id ? `${navSearchDropChip} ${navSearchDropChipActive}` : navSearchDropChip}
                              onMouseEnter={() => setActiveIndex(options.indexOf(option))}
                              onClick={(event) => {
                                event.preventDefault();
                                pick(option);
                              }}
                            >
                              {option.named.label}
                            </LocaleLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              )}
              {isIdle ? null : (
                <button
                  type="button"
                  className={navSearchDropAll}
                  onClick={submit}
                >
                  {total > hits.length ? t("search.drop.allResultsCount", { count: total }) : t("search.drop.allResults")}
                </button>
              )}
            </div>

            {newest.length ? (
              <div className={navSearchDropBlock}>
                <div className={navSearchDropNewHead}>
                  <p className={navSearchDropKicker}>{t("search.newIn")}</p>
                  <LocaleLink
                    href={`/collections/${getBrand().catalog.newInCollection}`}
                    onClick={close}
                  >
                    {t("search.seeAll")}
                  </LocaleLink>
                </div>
                <ul className={navSearchDropCards} role="list">
                  {newest.map((product) => (
                    <li key={product.id}>
                      <LocaleLink
                        href={`/products/${product.slug}`}
                        onClick={close}
                      >
                        {/* No photo: the empty tile, so the names stay in line. */}
                        <span className={`${productTile} aspect-[4/5]`}>
                          {product.imageUrl ? <SizedImage width={120} src={product.imageUrl} alt="" height={150} /> : null}
                        </span>
                        <span>{titleWords(product.title)}</span>
                      </LocaleLink>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
