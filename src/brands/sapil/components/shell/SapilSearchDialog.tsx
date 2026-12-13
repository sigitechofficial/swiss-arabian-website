"use client";

import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
import { useEffect, useMemo, useRef, type MouseEvent } from "react";
import { getBrand } from "@/lib/brand";
import { SEARCH_MIN_QUERY_LENGTH } from "@/features/search";
import { useHeaderSearch } from "@/features/search/hooks/useHeaderSearch";
import { useNewLaunchesPreview } from "@/features/search/hooks/useNewLaunchesPreview";
import { readRecentSearches } from "@/features/search/utils/recentSearches";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Dialog, cx } from "../../ui";
import { tintValue } from "../../ui/shared";
import { SearchIcon } from "../shared/icons";
import { SapilLink } from "../shared/SapilLink";
import { SapilProductCard } from "../product";
import type { ShopByChip } from "./shellData";

const LIMIT = 8;
const NEW_IN = 4;

export type SapilSearchDialogProps = {
  /**
   * The market's quick links (admin: Website → Navigation, "Shop by"; the same chips as the header
   * row and the phone menu), offered while the field is empty.
   */
  quickLinks?: ReadonlyArray<Pick<ShopByChip, "id" | "label" | "href" | "color" | "sale">>;
};

/**
 * v9 search sheet. An empty field is a place to start, as on Swiss Arabian, in Sapil's own look
 * (owner 2026-12-13: "on sapil search bottom sheet … something like we have for SA, adapted"):
 * recent searches, the market's quick links as pastel chips, and the brand's "New in". Typing shows
 * live results; Enter opens every result on the search page. Full height on a phone.
 */
export function SapilSearchDialog({ quickLinks = [] }: SapilSearchDialogProps) {
  const t = useSapilCopy();
  const { open, setOpen, query, setQuery, hits, search, goToResults } = useHeaderSearch({ limit: LIMIT });
  const inputRef = useRef<HTMLInputElement>(null);
  const typed = query.trim();
  const searching = typed.length >= SEARCH_MIN_QUERY_LENGTH;
  // Read each time the sheet opens, so a search made a moment ago is offered (browser only).
  const recents = useMemo(() => (open ? readRecentSearches() : []), [open]);
  const newest = useNewLaunchesPreview(open, NEW_IN);
  // D56: the automatic-discount price per card, one discovery request for the list (as SA).
  const cardOffer = useCardOffers([...(hits ?? []).slice(0, LIMIT), ...(newest ?? [])].map((product) => product.id));
  const newInHref = `/collections/${getBrand().catalog.newInCollection}`;

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const total = search.total;
  const status = !searching
    ? null
    : search.isLoading || search.tooShort || search.isFetching
      ? t("shell.searchLoading")
      : search.isError
        ? t("shell.searchError")
        : t("shell.searchCount", { count: total });
  // A link inside the sheet leaves it.
  const closeOnLink = (event: MouseEvent) => {
    if ((event.target as HTMLElement).closest("a")) setOpen(false);
  };
  const kicker = "m-0 mb-[12px] text-[12px] font-[700] tracking-[.08em] uppercase text-sapil-ink-2";

  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      label={t("shell.search")}
      wide
      closeLabel={t("shell.close")}
      className="max-900:min-h-[88dvh]"
    >
      <div
        className="pt-[40px] px-[16px] pb-[40px] max-900:pt-[24px] max-900:px-[20px] max-900:pb-[28px]"
        onClick={closeOnLink}
      >
        <form
          role="search"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            if (typed) goToResults();
          }}
          className="flex items-center gap-[12px] border-b border-sapil-ink pb-[10px] mb-[24px] me-[48px] [&>svg]:w-[22px] [&>svg]:h-[22px] [&>svg]:flex-none"
        >
          <SearchIcon />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("shell.searchPlaceholder")}
            aria-label={t("shell.search")}
            className="flex-1 min-w-0 border-0 bg-transparent font-sapil-serif text-[28px] font-[400] text-sapil-ink outline-none max-900:text-[22px] [&::-webkit-search-cancel-button]:appearance-none"
          />
        </form>

        {searching ? (
          <>
            <p className="text-sapil-muted mb-[24px] text-[15px]" aria-live="polite">
              {status}
            </p>
            {hits.length ? (
              <div className="grid grid-cols-4 gap-x-[24px] gap-y-[40px] max-900:grid-cols-2 max-900:gap-x-[16px] max-900:gap-y-[32px]">
                {hits.slice(0, LIMIT).map((p) => (
                  <SapilProductCard key={p.id} product={p} wishlist={false} quickView={false} imageSizes="(max-width: 900px) 50vw, 25vw" promoPrice={cardOffer(p.id).promoPrice} />
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <div className="grid gap-[28px]" data-search-idle="">
            {recents.length ? (
              <section aria-labelledby="sapil-search-recent">
                <h2 className={kicker} id="sapil-search-recent">
                  {t("shell.searchRecent")}
                </h2>
                <div className="flex flex-wrap gap-[8px]">
                  {recents.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => goToResults(item)}
                      className="inline-flex items-center gap-[8px] rounded-full border border-sapil-line-2 bg-sapil-white py-[8px] px-[14px] text-[14px] font-[500] text-sapil-ink cursor-pointer [&>svg]:w-[14px] [&>svg]:h-[14px] hover:border-sapil-ink"
                    >
                      <SearchIcon />
                      {item}
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
            {quickLinks.length ? (
              <section aria-labelledby="sapil-search-popular">
                <h2 className={kicker} id="sapil-search-popular">
                  {t("shell.searchPopular")}
                </h2>
                <div className="flex flex-wrap gap-[8px]">
                  {quickLinks.map((link) => (
                    <SapilLink
                      key={link.id}
                      href={link.href}
                      style={link.sale ? undefined : { background: tintValue(link.color) }}
                      className={cx(
                        "rounded-full py-[9px] px-[16px] text-[14px] font-[600] text-sapil-ink no-underline transition-transform motion-safe:hover:-translate-y-px",
                        link.sale && "border border-sapil-line-2 text-sapil-sale",
                      )}
                    >
                      {link.label}
                    </SapilLink>
                  ))}
                </div>
              </section>
            ) : null}
            {newest.length ? (
              <section aria-labelledby="sapil-search-new">
                <div className="mb-[12px] flex items-baseline justify-between gap-[12px]">
                  <h2 className={cx(kicker, "mb-0")} id="sapil-search-new">
                    {t("shell.searchNewIn")}
                  </h2>
                  <SapilLink href={newInHref} className="text-[14px] font-[600] underline underline-offset-[3px]">
                    {t("shell.searchSeeAll")}
                  </SapilLink>
                </div>
                <div className="grid grid-cols-4 gap-x-[24px] gap-y-[32px] max-900:grid-cols-2 max-900:gap-x-[16px]">
                  {newest.map((p) => (
                    <SapilProductCard key={p.id} product={p} wishlist={false} quickView={false} imageSizes="(max-width: 900px) 50vw, 25vw" promoPrice={cardOffer(p.id).promoPrice} />
                  ))}
                </div>
              </section>
            ) : null}
            <p className="m-0 text-sapil-muted text-[15px]">{t("shell.searchHint")}</p>
          </div>
        )}
      </div>
    </Dialog>
  );
}
