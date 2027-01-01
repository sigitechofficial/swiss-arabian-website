"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { SearchX } from "lucide-react";
import { StateIcon } from "@/components/ui/StateIcon";
import { groupSearchNamed, searchNamedHref, type SearchNamed } from "@/features/search/api/searchReading";
import { NAMED_ON_PAGE } from "@/features/search/components/SearchReadingNotice";
import { usePathname, useRouter } from "next/navigation";
import { DEFAULT_SEARCH_SORT, type CatalogSearchSort } from "@/features/catalog/api/catalog.service";
import { SEARCH_MIN_QUERY_LENGTH, useCatalogSearch } from "@/features/search";
import { useNewLaunchesPreview } from "@/features/search/hooks/useNewLaunchesPreview";
import { SEARCH_LIST, useSearchResultsReport } from "@/features/search/hooks/useSearchResultsReport";
import { useProductListEvents } from "@/lib/analytics/useProductListEvents";
import { rememberSearchQuery } from "@/features/search/utils/recentSearches";
import { searchHref } from "@/features/search/utils/searchUrl";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { localizeHref } from "@/lib/i18n/localePath";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Breadcrumbs, Button, Eyebrow, SearchClearButton, Wrap, cx } from "../../ui";
import { CatalogRoot } from "../../components/catalog/CatalogRoot";
import { InfiniteMore } from "../../components/catalog/InfiniteMore";
import { ListingToolbar } from "../../components/catalog/ListingToolbar";
import { GridMessage, ProductGrid } from "../../components/catalog/ProductGrid";
import { SapilSearchWish } from "../../components/catalog/SapilSearchWish";
import { ShopHero } from "../../components/catalog/ShopHero";
import { SapilLocaleLink } from "../../components/product/SapilLocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";

function SearchIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}

/**
 * `/search?q=` built from the shop page (v9 shop with the "Search" context):
 * a search box (v9 `.search-box`), the hero naming the query, a sort-only
 * toolbar and the grid with infinite scroll; "New in" when nothing matched.
 * Results come from the shared `useCatalogSearch`.
 */
export function SapilSearchPage({ query, sort = DEFAULT_SEARCH_SORT }: { query: string; sort?: CatalogSearchSort }) {
  const t = useSapilCopy();
  const router = useRouter();
  const pathname = usePathname() || "/";
  const trimmed = query.trim();
  const hasQuery = trimmed.length > 0;
  const tooShort = hasQuery && trimmed.length < SEARCH_MIN_QUERY_LENGTH;
  const [draft, setDraft] = useState(trimmed);
  const searchInput = useRef<HTMLInputElement>(null);
  useResetOnChange(trimmed, () => setDraft(trimmed));
  const search = useCatalogSearch(trimmed, { sort, immediate: true, infinite: true });
  const nothing = !hasQuery || tooShort || (!search.isLoading && !search.isError && !search.products.length);
  const newest = useNewLaunchesPreview(nothing, 4);

  useEffect(() => {
    if (trimmed.length >= SEARCH_MIN_QUERY_LENGTH) rememberSearchQuery(trimmed);
  }, [trimmed]);

  const reportClick = useSearchResultsReport(trimmed, search);
  const onResultClick = (event: MouseEvent<HTMLElement>) => {
    onProductClick(event);
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!link) return;
    const href = link.getAttribute("href") ?? "";
    const index = search.products.findIndex((product) => product.slug && href.endsWith(`/products/${product.slug}`));
    if (index >= 0) reportClick(search.products[index], index + 1);
  };
  // Only the answer to these words: until it lands the page shows the previous search's products.
  const onProductClick = useProductListEvents(hasQuery && search.isSettled ? SEARCH_LIST : null, search.products, trimmed);
  const reading = search.reading;
  const results = useRef<HTMLElement>(null);
  /** The empty state goes when products arrive: the focus moves to the section that then holds them. */
  const searchAgain = () => {
    results.current?.focus({ preventScroll: true });
    search.refetch();
  };

  const go = (q: string, nextSort: CatalogSearchSort = sort) =>
    router.push(localizeHref(searchHref({ q, sort: nextSort }), pathname));

  const sorts = [
    // Searches start in Best match order (C18), so it is a choice too.
    { value: "relevance", label: t("catalog.sortBestMatch") },
    { value: "newest", label: t("catalog.sortNewest") },
    { value: "price_asc", label: t("catalog.sortPriceAsc") },
    { value: "price_desc", label: t("catalog.sortPriceDesc") },
    { value: "name_asc", label: t("catalog.sortNameAsc") },
    { value: "name_desc", label: t("catalog.sortNameDesc") },
  ];

  return (
    <CatalogRoot>
      <Wrap>
        <Breadcrumbs label={t("content.breadcrumb")}
          LinkComponent={SapilLocaleLink}
          items={
            hasQuery
              ? [{ label: t("catalog.home"), href: "/" }, { label: t("catalog.search"), href: "/search" }, { label: `“${trimmed}”` }]
              : [{ label: t("catalog.home"), href: "/" }, { label: t("catalog.search") }]
          }
        />
        <form
          role="search"
          // A soft field, no hard underline (owner 2026-12-30).
          className="flex items-center gap-[12px] h-[44px] ps-[16px] pe-[16px] rounded-full bg-sapil-white shadow-[inset_0_0_0_1px_var(--sapil-line)] focus-within:shadow-[inset_0_0_0_1.5px_var(--sapil-ink)] mt-[16px] max-w-[720px] [&_svg]:w-[20px] [&_svg]:h-[20px] [&_svg]:text-sapil-muted"
          onSubmit={(event) => {
            event.preventDefault();
            if (draft.trim()) go(draft.trim());
          }}
        >
          <SearchIcon />
          <input
            ref={searchInput}
            type="search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("catalog.searchPlaceholder")}
            aria-label={t("catalog.search")}
            className="flex-1 min-w-0 border-0 bg-transparent text-[16px] text-sapil-ink outline-none max-600:text-[15px] [&::-webkit-search-cancel-button]:appearance-none"
          />
          {draft ? (
            <SearchClearButton
              label={t("catalog.clearSearch")}
              className="-me-[12px]"
              onClear={() => {
                setDraft("");
                searchInput.current?.focus();
                // A search on the page is cleared too: its results go, the focus stays in the field.
                if (hasQuery) router.replace(localizeHref("/search", pathname), { scroll: false });
              }}
            />
          ) : null}
          <button type="submit" className="sr-only">
            {t("catalog.searchSubmit")}
          </button>
        </form>
        {/* With a search, the results come first (owner 2026-12-30: "the real thing the user wants to see
            isn't in the first view"): no banner repeating the words the field already shows. */}
        {hasQuery ? (
          <div className="h-[8px]" aria-hidden="true" />
        ) : (
        <ShopHero
          kind={t("catalog.searchKind")}
          title={hasQuery ? `“${trimmed}”` : t("catalog.searchTitle")}
          sub={hasQuery ? t("catalog.searchResultsSub") : t("catalog.searchSub")}
          meta={
            tooShort
              ? t("catalog.searchTooShort", { count: SEARCH_MIN_QUERY_LENGTH })
              : hasQuery && search.isLoading
                ? t("catalog.searching")
                : hasQuery && !search.isError
                  ? t("catalog.searchCount", { count: search.total })
                  : undefined
          }
          color="sky"
          images={search.products
            .map((p) => p.imageUrl ?? p.imageUrls?.[0])
            .filter((src): src is string => Boolean(src))
            .slice(0, 3)}
        />
        )}
        {/* Drawn while the results load too, so the grid does not move down when they arrive. */}
        {hasQuery && !tooShort && (search.isLoading || search.products.length) ? (
          <ListingToolbar
            facets={[]}
            sorts={sorts}
            sort={sort}
            countLabel={
              search.isLoading
                ? undefined
                : search.products.length < search.total
                  ? t("catalog.count", { shown: search.products.length, total: search.total })
                  : t("catalog.searchCount", { count: search.total })
            }
            onToggle={() => {}}
            onClearFacet={() => {}}
            onClearAll={() => {}}
            onSort={(value) => go(trimmed, value as CatalogSearchSort)}
          />
        ) : null}
        <section ref={results} tabIndex={-1} aria-label={t("catalog.productsLabel")} className="pb-[48px] outline-none" onClickCapture={onResultClick}>
          {hasQuery && !tooShort && (search.isLoading || search.isError || search.products.length) ? (
            <>
              {reading && search.products.length ? (
                <div className="mb-[20px] grid gap-[10px]" data-search-reading="">
                  {reading.correctedQuery ? (
                    <p className="m-0 text-[14px] text-sapil-ink-2">
                      {t("catalog.searchCorrected", { query: reading.correctedQuery })}
                    </p>
                  ) : null}
                  {reading.relaxed && reading.unmatchedWords.length ? (
                    <p className="m-0 text-[14px] text-sapil-ink-2">
                      {t("catalog.searchRelaxedLine", { words: reading.unmatchedWords.join(" ") })}
                    </p>
                  ) : null}
                  {reading.named.length ? <NamedChips label={t("shell.searchPlaces")} items={reading.named.slice(0, NAMED_ON_PAGE)} /> : null}
                </div>
              ) : null}
              <ProductGrid
                products={search.products}
                loading={search.isLoading}
                loadFailed={search.isError}
                onRetry={search.refetch}
                empty={null}
              />
              <InfiniteMore
                hasNext={search.hasNextPage}
                loading={search.isFetchingNextPage}
                nextHref={null}
                onLoadMore={search.fetchNextPage}
              />
            </>
          ) : (
            <>
              {hasQuery && !tooShort ? (
                <div className="flex flex-col items-center px-[16px] pt-[24px] pb-[8px] text-center">
                  <div className="flex flex-col items-center" role="status">
                    <StateIcon icon={SearchX} className="mb-[14px] grid size-14 place-items-center rounded-full bg-sapil-white text-sapil-ink shadow-[inset_0_0_0_1px_var(--sapil-line)]" />
                    <h2 className="m-0 text-[20px] leading-[1.25] !font-[400] text-sapil-ink wrap-anywhere">
                      {t("catalog.searchNoMatchTitle", { query: trimmed })}
                    </h2>
                    <p className="m-0 mt-[8px] max-w-[460px] text-[14px] leading-[1.6] text-sapil-ink-2">{t("catalog.searchNoMatchTips")}</p>
                  </div>
                  {/* Only for the server's answer to these words, not the previous search's still on screen. */}
                  {search.isSettled ? <SapilSearchWish key={trimmed} words={trimmed} onHasResults={searchAgain} /> : null}
                  {reading?.explore.length ? (
                    <div className="mt-[22px] grid justify-items-center gap-[10px]">
                      <p className="m-0 text-[14px] font-[500] text-sapil-ink-2">{t("shell.searchExplore")}</p>
                      <NamedChips label={t("shell.searchExplore")} items={reading.explore} centered />
                    </div>
                  ) : null}
                  <div className="mt-[22px] flex flex-wrap items-center justify-center gap-[12px]">
                    <Button href="/products" LinkComponent={SapilLocaleLink}>
                      {t("catalog.browseAll")}
                    </Button>
                  </div>
                  <p className="m-0 mt-[18px] text-[14px] text-sapil-ink-2">
                    <TextWithLinks
                      text={t("catalog.searchHelp", linkSlots(["contact"]))}
                      links={{
                        contact: (
                          <SapilLocaleLink href="/contact" className="font-[500] text-sapil-ink underline underline-offset-[3px]">
                            {t("catalog.searchContact")}
                          </SapilLocaleLink>
                        ),
                      }}
                    />
                  </p>
                </div>
              ) : (
              <div className="grid">
                <GridMessage
                  title={t("catalog.searchStartTitle")}
                  action={
                    <Button href="/products" LinkComponent={SapilLocaleLink}>
                      {t("catalog.browseAll")}
                    </Button>
                  }
                >
                  {t("catalog.searchStartBody")}
                </GridMessage>
              </div>
              )}
              {newest.length ? (
                <div className="mt-[28px]">
                  <Eyebrow className="mb-[20px]">{t("catalog.searchNewIn")}</Eyebrow>
                  <ProductGrid products={newest} empty={null} aboveFold={false} />
                </div>
              ) : null}
            </>
          )}
        </section>
      </Wrap>
    </CatalogRoot>
  );
}

/** Collections, scent families and notes as Sapil chips, each saying what it is. */
/**
 * Collections, families and notes grouped by kind: one small label per group ("Scent families"),
 * chips with the name only (owner 2026-12-31: "why writing scent family and collections with
 * everything"; a word naming a family and a note stands under each group).
 */
function NamedChips({ label, items, centered = false }: { label: string; items: readonly SearchNamed[]; centered?: boolean }) {
  const t = useSapilCopy();
  const kindKey = { collection: "shell.searchKindCollection", family: "shell.searchKindFamily", note: "shell.searchKindNote" } as const;
  const row = cx("flex flex-wrap items-center gap-[8px]", centered && "justify-center");
  return (
    <nav aria-label={label} className="grid gap-[8px]">
      {groupSearchNamed(items).map((group) => {
        const groupLabel = t(kindKey[group.kind], { count: group.items.length });
        return (
          <div key={group.kind} className={row}>
            <span className="text-[13px] font-[500] text-sapil-ink-2">{groupLabel}</span>
            <ul className={cx("m-0 list-none p-0", row)} aria-label={groupLabel}>
              {group.items.map((item) => (
                <li key={`${item.kind}:${item.key}`}>
                  <SapilLocaleLink
                    href={searchNamedHref(item)}
                    className="inline-flex items-center rounded-full border border-sapil-line-2 bg-sapil-white py-[8px] px-[14px] text-[14px] font-[500] text-sapil-ink no-underline hover:border-sapil-ink"
                  >
                    {item.label}
                  </SapilLocaleLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
