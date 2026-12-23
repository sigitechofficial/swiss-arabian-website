import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { routeTranslator } from "@/lib/i18n/routeLocale";

type BlogPaginationProps = {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
};

/** Pages shown: the first, the last, and two on each side of the current one ("…" between). */
export function paginationItems(page: number, totalPages: number): (number | "gap")[] {
  const wanted = new Set([1, totalPages, page - 2, page - 1, page, page + 1, page + 2]);
  const pages = [...wanted].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  for (const n of pages) {
    const last = out[out.length - 1];
    if (typeof last === "number" && n - last > 1) out.push("gap");
    out.push(n);
  }
  return out;
}

/**
 * Figma blog pagination — Previous, numbered squares, Next (server component: no browser code).
 * Every page stays reachable: the current one and its neighbours are always shown.
 */
export async function BlogPagination({ page, totalPages, hrefForPage }: BlogPaginationProps) {
  if (totalPages <= 1) return null;
  const { t: copy } = await routeTranslator();
  const cell = "inline-flex h-[38px] min-w-[38px] items-center justify-center text-caption font-semibold text-sa-primary";
  const arrow = (dir: "prev" | "next") => (
    <span aria-hidden className="inline-block rtl:-scale-x-100">
      {dir === "prev" ? "←" : "→"}
    </span>
  );

  return (
    <nav className="flex flex-wrap items-center justify-center gap-0 pt-2" aria-label={copy("blog.pagination.label")}>
      {page > 1 ? (
        <LocaleLink href={hrefForPage(page - 1)} rel="prev" className={`${cell} min-w-[77px] px-4 transition-colors hover:text-terra`} scroll>
          {arrow("prev")} {copy("pagination.previous")}
        </LocaleLink>
      ) : null}
      {paginationItems(page, totalPages).map((n, i) =>
        n === "gap" ? (
          <span key={`gap-${i}`} className={`${cell} text-sa-muted`} aria-hidden>
            …
          </span>
        ) : n === page ? (
          <span key={n} aria-current="page" className={`${cell} bg-terra text-white`}>
            {n}
          </span>
        ) : (
          <LocaleLink
            key={n}
            href={hrefForPage(n)}
            aria-label={copy("blog.pagination.page", { page: n })}
            className={`${cell} cursor-pointer transition-colors hover:text-terra`}
            scroll
          >
            {n}
          </LocaleLink>
        ),
      )}
      {page < totalPages ? (
        <LocaleLink href={hrefForPage(page + 1)} rel="next" className={`${cell} min-w-[77px] px-4 transition-colors hover:text-terra`} scroll>
          {copy("pagination.next")} {arrow("next")}
        </LocaleLink>
      ) : null}
    </nav>
  );
}
