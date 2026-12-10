import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { routeTranslator } from "@/lib/i18n/routeLocale";

type BlogPaginationProps = {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
};

/** Figma blog pagination — numbered squares + Next → (server component: no browser code). */
export async function BlogPagination({
  page,
  totalPages,
  hrefForPage,
}: BlogPaginationProps) {
  if (totalPages <= 1) return null;
  const { t: copy } = await routeTranslator();

  const pages = Array.from(
    { length: Math.min(totalPages, 3) },
    (_, i) => i + 1,
  );
  const nextDisabled = page >= totalPages;

  const cell =
    "inline-flex h-[38px] min-w-[38px] items-center justify-center text-caption font-semibold text-sa-primary";

  return (
    <nav
      className="flex items-center justify-center gap-0 pt-2"
      aria-label={copy("blog.pagination.label")}
    >
      {pages.map((n) =>
        n === page ? (
          <span
            key={n}
            aria-current="page"
            className={`${cell} bg-terra text-white`}
          >
            {n}
          </span>
        ) : (
          <LocaleLink
            key={n}
            href={hrefForPage(n)}
            className={`${cell} cursor-pointer transition-colors hover:text-terra`}
            scroll
          >
            {n}
          </LocaleLink>
        ),
      )}
      {nextDisabled ? (
        <span className={`${cell} min-w-[77px] px-4 opacity-40`} aria-disabled>
          {copy("pagination.next")}{" "}
          <span aria-hidden className="inline-block rtl:-scale-x-100">
            →
          </span>
        </span>
      ) : (
        <LocaleLink
          href={hrefForPage(page + 1)}
          className={`${cell} min-w-[77px] cursor-pointer px-4 transition-colors hover:text-terra`}
          scroll
        >
          {copy("pagination.next")}{" "}
          <span aria-hidden className="inline-block rtl:-scale-x-100">
            →
          </span>
        </LocaleLink>
      )}
    </nav>
  );
}
