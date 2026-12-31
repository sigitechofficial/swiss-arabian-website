"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { searchNamedHref, type SearchNamed, type SearchReading } from "../api/searchReading";
import { searchHref } from "../utils/searchUrl";

/** Named places over the results: a few, so the products stay in the first view on a phone. */
export const NAMED_ON_PAGE = 4;

const link = "font-medium text-copper underline! underline-offset-[3px]";
const chip =
  "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-caption font-medium no-underline border-[var(--line)] bg-white text-[var(--ink)] hover:border-copper hover:text-copper";

/**
 * How the shop read the search, over its results (SEARCH-ENT): a corrected spelling ("Showing results
 * for vanilla"), words no product has, and the collections, scent families and notes the words name,
 * as links.
 */
export function SearchReadingNotice({ reading }: { reading: SearchReading | null | undefined }) {
  const t = useShopCopy();
  if (!reading) return null;
  const corrected = reading.correctedQuery;
  return (
    <div className="grid gap-2 pb-3" data-search-reading="">
      {corrected ? (
        <p className="m-0 text-body-sm text-[var(--ink-2)]">
          <TextWithLinks
            text={t("search.correctedTo", linkSlots(["query"]))}
            links={{ query: <LocaleLink className={link} href={searchHref({ q: corrected })}><bdi>{corrected}</bdi></LocaleLink> }}
          />
        </p>
      ) : null}
      {reading.relaxed && reading.unmatchedWords.length ? (
        <p className="m-0 text-body-sm text-[var(--ink-2)]">
          {t("search.relaxed", { words: reading.unmatchedWords.join(" ") })}
        </p>
      ) : null}
      {reading.named.length ? <SearchNamedLinks title={t("search.named.title")} items={reading.named.slice(0, NAMED_ON_PAGE)} /> : null}
    </div>
  );
}

/** Collections, families and notes as chips, each saying what it is. */
export function SearchNamedLinks({ title, items }: { title: string; items: readonly SearchNamed[] }) {
  const t = useShopCopy();
  return (
    <nav aria-label={title}>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0" role="list">
        {items.map((item) => (
          <li key={`${item.kind}:${item.key}`}>
            <LocaleLink className={chip} href={searchNamedHref(item)}>
              <span>{item.label}</span>
              <span className="font-normal text-[var(--ink-2)]">{t(`search.named.${item.kind}`)}</span>
            </LocaleLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
