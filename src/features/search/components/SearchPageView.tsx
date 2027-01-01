"use client";

import { sectionHeadingSize } from "@/styles/headingSize";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { usePathname, useRouter } from "next/navigation";
import { localizeHref } from "@/lib/i18n/localePath";
import { useEffect, useRef, type ReactNode } from "react";
import { recommendationIndexForClick } from "@/lib/analytics/useRecommendationTracking";
import { useProductListEvents } from "@/lib/analytics/useProductListEvents";
import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
import { CatalogInfiniteSentinel } from "@/features/catalog/components/CatalogInfiniteSentinel";
import { toCatalogProducts } from "@/features/catalog/utils/toCatalogProduct";
import { DEFAULT_SEARCH_SORT, type CatalogSearchSort } from "@/features/catalog/api/catalog.service";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
import {
  SEARCH_MIN_QUERY_LENGTH,
  SEARCH_SORT_OPTIONS,
} from "../constants";
import { useCatalogSearch } from "../hooks/useCatalogSearch";
import { SEARCH_LIST, useSearchResultsReport } from "../hooks/useSearchResultsReport";
import { useNewLaunchesPreview } from "../hooks/useNewLaunchesPreview";
import { useSearchShortcuts } from "../hooks/useSearchShortcuts";
import { rememberSearchQuery } from "../utils/recentSearches";
import {
  catalogStatus,
  emptyCta,
  emptyEyebrow,
  emptyText,
  emptyTitle,
  toolbarRow,
} from "@/features/catalog/catalogChrome";
import { CatalogCount } from "@/features/catalog/components/catalog/CatalogCount";
import { CatalogSortMenu } from "@/features/catalog/components/catalog/CatalogSortMenu";
import { crumbs, crumbsList, searchProductGrid } from "@/styles/shopChrome";
import { tapArea } from "@/styles/tapArea";
import { pageContainer } from "@/styles/siteChrome";
import { SearchX } from "lucide-react";
import { StateIcon } from "@/components/ui/StateIcon";
import type { SearchReading } from "../api/searchReading";
import { SearchNamedLinks, SearchReadingNotice } from "./SearchReadingNotice";
import { SearchWishBlock } from "./SearchWishBlock";

function searchHref(input: {
  q: string;
  sort?: CatalogSearchSort;
}): string {
  const params = new URLSearchParams();
  if (input.q) params.set("q", input.q);
  if (input.sort && input.sort !== DEFAULT_SEARCH_SORT) params.set("sort", input.sort);
  const qs = params.toString();
  return qs ? `/search?${qs}` : "/search";
}

export function SearchPageView({
  query,
  sort = DEFAULT_SEARCH_SORT,
}: {
  query: string;
  sort?: CatalogSearchSort;
}) {
  const t = useShopCopy();
  const router = useRouter();
  const pathname = usePathname() || "/";
  const trimmed = query.trim();
  const hasQuery = trimmed.length > 0;
  const tooShortQuery = hasQuery && trimmed.length < SEARCH_MIN_QUERY_LENGTH;
  const {
    products,
    reading,
    total,
    isLoading,
    isSettled,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    refetch,
  } = useCatalogSearch(trimmed, { sort, immediate: true, infinite: true });

  const showDiscover = !hasQuery || tooShortQuery || (!isLoading && !isError && !products.length);
  const newest = useNewLaunchesPreview(showDiscover, 4);
  const cards = toCatalogProducts(products);
  // Gap 37: the same offer line and promo price as the collection grid.
  const cardOffer = useCardOffers(cards.map((product) => product.id));

  useEffect(() => {
    if (trimmed.length >= SEARCH_MIN_QUERY_LENGTH) rememberSearchQuery(trimmed);
  }, [trimmed]);

  const reportClick = useSearchResultsReport(trimmed, { isSettled, total });
  // Only the answer to these words: until it lands the page shows the previous search's products.
  const onProductClick = useProductListEvents(hasQuery && isSettled ? SEARCH_LIST : null, products, trimmed);

  const noMatch = hasQuery && !tooShortQuery && !isError && !isLoading && !products.length;

  const statusRef = useRef<HTMLParagraphElement>(null);
  /** The empty state goes when products arrive: the focus moves to the line that then counts them. */
  const searchAgain = () => {
    statusRef.current?.focus({ preventScroll: true });
    refetch();
  };

  return (
    <div className="bg-[var(--cream,#faf6ee)] pb-[clamp(3rem,6vw,5rem)]">
      <div className={pageContainer}>
        <nav className={crumbs} aria-label={t("account.breadcrumbNav")}>
          <ol className={crumbsList} role="list">
            <li>
              <LocaleLink href="/">{t("home")}</LocaleLink>
            </li>
            {hasQuery ? (
              <>
                <li>
                  <LocaleLink href="/search">{t("nav.search")}</LocaleLink>
                </li>
                <li aria-current="page">“{trimmed}”</li>
              </>
            ) : (
              <li aria-current="page">{t("nav.search")}</li>
            )}
          </ol>
        </nav>

        {/* Nothing found: the empty state below holds the page's heading, with its icon. */}
        {noMatch ? null : (
        <header className="flex items-baseline justify-between gap-x-6 pt-1 pb-1 min-[768px]:pt-2 min-[768px]:pb-2">
          <h1 className={`m-0 min-w-0 font-[family-name:var(--font-display,inherit)] text-[clamp(1.35rem,2.2vw,1.85rem)] leading-[1.2] font-medium wrap-anywhere text-[var(--ink,#241f1b)]`} id="search-heading">
            {hasQuery ? (
              <TextWithLinks
                text={t("search.resultsFor", linkSlots(["query"]))}
                links={{ query: <em className="font-normal text-[var(--copper,#8c4435)] italic">“{trimmed}”</em> }}
              />
            ) : (
              t("search.find")
            )}
          </h1>
          {hasQuery ? (
            <LocaleLink className={`${tapArea} shrink-0 text-caption font-semibold tracking-[0.02em] text-[var(--copper,#8c4435)] capitalize underline! underline-offset-[3px]`} href="/search">
              {t("search.clear")}
            </LocaleLink>
          ) : null}
        </header>
        )}

        {/* One line for what the search found or is doing, with the sort beside it. */}
        <div className={noMatch ? "sr-only" : toolbarRow}>
          <p ref={statusRef} tabIndex={-1} className={`${catalogStatus} outline-none`} aria-live="polite">
            {tooShortQuery ? (
              t("search.tooShort", { count: SEARCH_MIN_QUERY_LENGTH })
            ) : isError ? (
              t("search.unreachable")
            ) : !hasQuery ? (
              t("search.hint")
            ) : isLoading ? (
              t("search.searching")
            ) : products.length ? (
              <CatalogCount shown={products.length} total={total} />
            ) : (
              t("search.empty.count")
            )}
          </p>
          {hasQuery && !tooShortQuery && (products.length || isLoading) ? (
            <CatalogSortMenu
              label={t("search.sort")}
              value={sort}
              options={SEARCH_SORT_OPTIONS.map((option) => ({ value: option.value, label: t(option.label) }))}
              onChange={(next) => {
                router.push(localizeHref(searchHref({ q: trimmed, sort: next }), pathname));
              }}
            />
          ) : null}
        </div>

        {isError ? (
          <div className="mx-auto flex max-w-[460px] flex-col items-center px-4 pt-10 text-center">
            <p className={emptyEyebrow}>{t("cart.unavailable.UNAVAILABLE")}</p>
            <h2 className={emptyTitle}>{t("search.loadFailed")}</h2>
            <p className={emptyText}>{t("search.loadFailedBody")}</p>
            <button type="button" className={emptyCta} onClick={() => void refetch()}>
              {t("tryAgain")}
            </button>
          </div>
        ) : isLoading && hasQuery && !tooShortQuery ? null : cards.length ? (
          <>
          <SearchReadingNotice reading={reading} />
          <section
            aria-labelledby="search-heading"
            onClickCapture={(event) => {
              const target = event.target instanceof Element ? event.target : null;
              if (!target) return;
              const index = recommendationIndexForClick(target, event.currentTarget, cards);
              if (index >= 0) reportClick(cards[index], index + 1);
              onProductClick(event);
            }}
          >
            <WishlistStatusScope>
              <ul className={searchProductGrid} role="list">
                {cards.map((product) => (
                  <CatalogProductCard
                    key={product.id}
                    product={product}
                    hideAdd={product.isSellable === false}
                    {...cardOffer(product.id)}
                  />
                ))}
              </ul>
            </WishlistStatusScope>
            <CatalogInfiniteSentinel
              disabled={!hasNextPage}
              loading={isFetchingNextPage}
              onVisible={fetchNextPage}
            />
          </section>
          </>
        ) : (
          <>
            {noMatch ? (
              <SearchNoResults query={trimmed} reading={reading}>
                {/* Only for the server's answer to these words, not the previous search's still on screen. */}
                {isSettled ? <SearchWishBlock key={trimmed} words={trimmed} onHasResults={searchAgain} /> : null}
              </SearchNoResults>
            ) : null}
            <SearchDiscover newest={newest} />
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Nothing found (SEARCH-ENT): what happened, in the shop's empty-state look, and where to go on: the
 * scent families and collections the shop holds most of, tips, and a way to ask the shop. Never a
 * dead end.
 */
function SearchNoResults({
  query,
  reading,
  children,
}: {
  query: string;
  reading: SearchReading | null;
  children?: ReactNode;
}) {
  const t = useShopCopy();
  const explore = reading?.explore ?? [];
  return (
    <div className="flex flex-col items-center px-4 pt-8 pb-6 text-center">
      <div className="flex flex-col items-center" role="status">
        <StateIcon icon={SearchX} />
        <h1 className={`${emptyTitle} wrap-anywhere`} id="search-heading">
          {t("search.empty.nothing", { query })}
        </h1>
        <p className={`${emptyText} max-w-[460px]`}>{t("search.empty.tips")}</p>
      </div>
      {children}
      {explore.length ? (
        <div className="mt-6 grid justify-items-center gap-3">
          <p className="m-0 text-caption font-medium text-[var(--ink-2)]">{t("search.empty.explore")}</p>
          <SearchNamedLinks title={t("search.empty.explore")} items={explore} centered />
        </div>
      ) : null}
      <p className="mt-6 mb-0 text-body-sm text-[var(--ink-2)]">
        <TextWithLinks
          text={t("search.empty.help", linkSlots(["contact"]))}
          links={{
            contact: (
              <LocaleLink className="font-medium text-copper underline! underline-offset-[3px]" href="/contact">
                {t("search.empty.contact")}
              </LocaleLink>
            ),
          }}
        />
      </p>
    </div>
  );
}

function SearchDiscover({
  newest,
}: {
  newest: ReturnType<typeof useNewLaunchesPreview>;
}) {
  const t = useShopCopy();
  const shortcuts = useSearchShortcuts();
  const newestCards = toCatalogProducts(newest);
  const cardOffer = useCardOffers(newestCards.map((product) => product.id));
  return (
    <div>
      {/* The page's title and its line already say what happened: here only the ways on. */}
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0 pb-4" role="list">
        {shortcuts.map((item) => (
          <li key={item.href}>
            <LocaleLink className="inline-flex min-h-10 items-center rounded-full border px-4 text-caption font-medium no-underline border-[var(--line,#d9ccb4)] bg-white text-[var(--ink,#241f1b)] hover:border-[var(--copper,#8c4435)] hover:text-[var(--copper,#8c4435)]" href={item.href}>{t(item.label)}</LocaleLink>
          </li>
        ))}
        <li>
          <LocaleLink className="inline-flex min-h-10 items-center rounded-full border px-4 text-caption font-medium no-underline border-copper bg-copper text-white! transition-colors hover:bg-copper-deep" href="/products">
            {t("search.browseAll")}
          </LocaleLink>
        </li>
      </ul>

      {newest.length ? (
        <section className="pt-4 pb-[clamp(1rem,2.5vw,1.5rem)]" aria-labelledby="search-new-in">
          <div className="mb-4 flex items-baseline justify-between gap-4 min-[768px]:mb-6">
            <h2 className={`m-0 font-[family-name:var(--font-display)] ${sectionHeadingSize} leading-[1.1] font-medium text-[var(--ink,#241f1b)] capitalize`} id="search-new-in">
              {t("search.newIn")}
            </h2>
            <LocaleLink className="text-caption font-semibold tracking-[0.02em] text-[var(--copper,#8c4435)] capitalize underline! underline-offset-[3px]" href="/collections/new-launches">{t("search.seeAll")}</LocaleLink>
          </div>
          <WishlistStatusScope>
            <ul className={searchProductGrid} role="list">
              {newestCards.map((product) => (
                <CatalogProductCard
                  key={product.id}
                  product={product}
                  hideAdd={product.isSellable === false}
                  {...cardOffer(product.id)}
                />
              ))}
            </ul>
          </WishlistStatusScope>
        </section>
      ) : null}
    </div>
  );
}
