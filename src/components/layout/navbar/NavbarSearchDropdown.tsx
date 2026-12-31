"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { getBrand } from "@/lib/brand";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { productTile } from "@/styles/productCard";
import { usePathname, useRouter } from "next/navigation";
import { localizeHref } from "@/lib/i18n/localePath";
import {
  useCatalogSearch,
  SEARCH_MIN_QUERY_LENGTH,
} from "@/features/search";
import { useNewLaunchesPreview } from "@/features/search/hooks/useNewLaunchesPreview";
import { useRecentSearches } from "@/features/search/hooks/useRecentSearches";
import { useSearchShortcuts } from "@/features/search/hooks/useSearchShortcuts";
import type { ProductSummary } from "@/features/catalog/types/product";
import {
  navSearch,
  navSearchDrop,
  navSearchDropAll,
  navSearchDropBlock,
  navSearchDropCards,
  navSearchDropEmpty,
  navSearchDropHits,
  navSearchDropKicker,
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
  onPick,
}: {
  product: ProductSummary;
  onPick: () => void;
}) {
  return (
    <li>
      <LocaleLink href={`/products/${product.slug}`} onClick={onPick}>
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
        <span className={navSearchDropName}>{titleWords(product.title)}</span>
        <ChevronGlyph />
      </LocaleLink>
    </li>
  );
}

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
  const search = useCatalogSearch(query, { limit: 6 });
  const hits = search.products;
  const newest = useNewLaunchesPreview(open);
  const shortcuts = useSearchShortcuts();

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
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="nav-search-drop"
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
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
              ) : hits.length ? (
                <ul className={navSearchDropHits} role="list">
                  {hits.map((product) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      onPick={() => {
                        remember(trimmed);
                        close();
                      }}
                    />
                  ))}
                </ul>
              ) : (
                // "No matches" only once the server answered exactly what is typed.
                <p className={navSearchDropEmpty} role="status">
                  {search.isSettled
                    ? t("search.drop.empty")
                    : search.isError && !search.isSearching
                      ? t("search.unreachable")
                      : t("search.searching")}
                </p>
              )}
              {isIdle ? null : (
                <button
                  type="button"
                  className={navSearchDropAll}
                  onClick={submit}
                >
                  {t("search.drop.allResults")}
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
