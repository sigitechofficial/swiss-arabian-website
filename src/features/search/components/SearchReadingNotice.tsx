"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { groupSearchNamed, searchNamedHref, type SearchNamed, type SearchReading } from "../api/searchReading";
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

/**
 * Collections, families and notes as chips, grouped by kind: a small label per group ("Scent
 * families"), the chips with the name only (owner 2026-12-31: the kind is not repeated on every chip;
 * "Woody" naming a family and a note stands under each group).
 */
export function SearchNamedLinks({ title, items, centered = false }: { title: string; items: readonly SearchNamed[]; centered?: boolean }) {
  const t = useShopCopy();
  return (
    <nav aria-label={title} className="grid gap-2">
      {groupSearchNamed(items).map((group) => {
        const label = t(`search.named.${group.kind}`, { count: group.items.length });
        return (
          <div key={group.kind} className={`flex flex-wrap items-center gap-2${centered ? " justify-center" : ""}`}>
            <span className="text-label font-medium text-[var(--ink-2)]">{label}</span>
            <ul className={`m-0 flex list-none flex-wrap gap-2 p-0${centered ? " justify-center" : ""}`} role="list" aria-label={label}>
              {group.items.map((item) => (
                <li key={`${item.kind}:${item.key}`}>
                  <LocaleLink className={chip} href={searchNamedHref(item)}>
                    {item.label}
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
