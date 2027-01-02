"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { cx } from "../../ui/shared";

export type ToolbarFacetOption = {
  value: string;
  label: string;
  /** Products with this option (from the listing API's facets), when known. */
  count?: number;
};

export type ToolbarFacet = {
  key: string;
  title: string;
  options: ToolbarFacetOption[];
  /** Selected option values. */
  selected: string[];
};

export type ListingToolbarProps = {
  facets: ToolbarFacet[];
  sorts: { value: string; label: string }[];
  sort: string;
  /** "24 of 120": shown / total. */
  countLabel?: string;
  onToggle: (facetKey: string, value: string) => void;
  onClearFacet: (facetKey: string) => void;
  onClearAll: () => void;
  onSort: (value: string) => void;
  className?: string;
};

// The filter's arrow in the logo blue, like every Sapil icon; the label stays ink (owner 2026-12-15).
function Chevron() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="text-sapil-accent">
      <path d="m7 10 5 5 5-5" />
    </svg>
  );
}
function Tick() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

const SORT_KEY = "__sort";

const FDD =
  "inline-flex items-center gap-[6px] h-[38px] ps-[14px] pe-[10px] rounded-full bg-sapil-card border border-sapil-line-2 text-[13px] font-[500] whitespace-nowrap [transition:border-color_.18s,background_.18s,color_.18s] hover:border-sapil-accent aria-expanded:border-sapil-accent [&_svg]:w-[14px] [&_svg]:h-[14px] [&_svg]:[transition:transform_.2s_var(--sapil-ease)] aria-expanded:[&_svg]:[transform:rotate(180deg)] max-900:flex-none max-900:h-[38px] max-900:text-[13px]";
const OPT =
  "flex items-center gap-[12px] py-[11px] px-[12px] rounded-[12px] text-[14px] text-start [transition:background_.15s] hover:bg-sapil-sand [&>i]:w-[20px] [&>i]:h-[20px] [&>i]:border-[1.5px] [&>i]:border-sapil-line-2 [&>i]:grid [&>i]:place-items-center [&>i]:flex-none [&>i]:[transition:all_.15s] [&>i_svg]:w-[13px] [&>i_svg]:h-[13px] [&>i_svg]:text-sapil-white [&>i_svg]:opacity-0 aria-pressed:[&>i]:bg-sapil-accent aria-pressed:[&>i]:border-sapil-accent aria-pressed:[&>i_svg]:opacity-100";

/**
 * v9 filter bar (`.toolbar`, `filterUI()`): one dropdown per facet plus sort,
 * each opening a small menu of options with counts right under its button;
 * active filters as removable pills; the result count. Sticky under the header.
 * Presentational: the page owns the filter state (in the address).
 */
export function ListingToolbar({
  facets,
  sorts,
  sort,
  countLabel,
  onToggle,
  onClearFacet,
  onClearAll,
  onSort,
  className,
}: ListingToolbarProps) {
  const t = useSapilCopy();
  const menuId = useId();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
  const toolbarRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  // Stuck to the top of the window: the bar gets a black band across the page and floats (owner
  // 2026-12-31: on the beige cards it faded away). At rest it keeps its own look (2026-12-30).
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = toolbarRef.current;
    if (!el) return;
    const check = () => {
      const top = parseFloat(getComputedStyle(el).top) || 0;
      setStuck(window.scrollY > 0 && el.getBoundingClientRect().top <= top + 1);
    };
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);
  const menuRef = useRef<HTMLDivElement>(null);
  const shown = facets.filter((f) => f.options.length || f.selected.length);
  const sortLabel = sorts.find((s) => s.value === sort)?.label ?? sorts[0]?.label ?? "";
  const openFacet = shown.find((f) => f.key === openKey);
  const active = shown.flatMap((f) =>
    f.selected.map((v) => ({ key: f.key, value: v, label: f.options.find((o) => o.value === v)?.label ?? v })),
  );

  const close = useCallback((focusButton = false) => {
    setOpenKey((current) => {
      if (focusButton && current) {
        barRef.current?.querySelector<HTMLButtonElement>(`[data-dd="${CSS.escape(current)}"]`)?.focus();
      }
      return null;
    });
  }, []);

  // Place the menu under its button, kept inside the toolbar (v9 drawMenu()).
  const place = useCallback(() => {
    const toolbar = toolbarRef.current;
    const menu = menuRef.current;
    if (!toolbar || !menu || !openKey) return;
    const button = barRef.current?.querySelector<HTMLElement>(`[data-dd="${CSS.escape(openKey)}"]`);
    if (!button) return;
    const tb = toolbar.getBoundingClientRect();
    const r = button.getBoundingClientRect();
    const rtl = getComputedStyle(toolbar).direction === "rtl";
    const offset = rtl ? tb.right - r.right : r.left - tb.left;
    const start = Math.max(0, Math.min(offset, tb.width - menu.offsetWidth));
    setMenuStyle({ insetInlineStart: `${start}px` });
  }, [openKey]);

  useLayoutEffect(() => {
    place();
  }, [place]);

  useEffect(() => {
    if (!openKey) return;
    const onDown = (event: MouseEvent) => {
      const path = event.composedPath();
      if (!path.includes(menuRef.current as EventTarget) && !path.includes(barRef.current as EventTarget)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
    };
  }, [close, openKey, place]);

  const toggleMenu = (key: string) => setOpenKey((current) => (current === key ? null : key));

  return (
    <div
      ref={toolbarRef}
      data-sapil-toolbar=""
      // Stuck, the bar and the header are one navbar: the header gives up its line and shadow (styles.css).
      data-stuck={stuck ? "" : undefined}
      className={cx(
        // No divider line at rest and a small gap to the grid (owner 2026-12-30: "too much unnecessary spacing
        // and hard lines"). Stuck under the header: a band the page's width in the header's own colour, one piece
        // with it (owner 2027-01-02, replacing the black band of 2026-12-31), a hairline and soft shadow under it.
        "sticky top-[var(--sapil-sticky-h,76px)] z-[20] flex items-center gap-[12px] flex-wrap py-[12px] mb-[16px]",
        "before:content-[''] before:absolute before:inset-y-0 before:inset-x-[calc(50%-50vw)] before:z-[-1] before:bg-sapil-white before:border-b before:border-sapil-line before:shadow-[0_10px_24px_-20px_rgba(60,45,30,.4)] before:opacity-0 before:[transition:opacity_.2s]",
        stuck && "before:opacity-100",
        className,
      )}
    >
      <div
        ref={barRef}
        role="group"
        aria-label={t("catalog.filtersLabel")}
        // Phones: a full-width row that scrolls sideways when there are filter chips; with the sort alone
        // (search) it keeps its own width, so the count sits beside it, not on a line of its own.
        className={cx(
          "flex gap-[8px] flex-wrap",
          shown.length > 0 &&
            "max-900:flex-nowrap max-900:overflow-x-auto max-900:[scrollbar-width:none] max-900:[&::-webkit-scrollbar]:hidden max-900:-mx-sapil-gut max-900:px-sapil-gut max-900:w-[calc(100%+var(--sapil-gut)*2)]",
        )}
      >
        {shown.map((f) => (
          <button
            key={f.key}
            type="button"
            data-dd={f.key}
            aria-haspopup="true"
            aria-expanded={openKey === f.key}
            aria-controls={openKey === f.key ? menuId : undefined}
            onClick={() => toggleMenu(f.key)}
            className={cx(FDD, f.selected.length > 0 && "border-sapil-accent")}
          >
            {f.title}
            {f.selected.length ? (
              <b className="min-w-[20px] h-[20px] px-[6px] rounded-full bg-sapil-accent text-sapil-white text-[12px] grid place-items-center">
                {f.selected.length}
              </b>
            ) : null}
            <Chevron />
          </button>
        ))}
        {sorts.length ? (
          <button
            type="button"
            data-dd={SORT_KEY}
            aria-haspopup="true"
            aria-expanded={openKey === SORT_KEY}
            aria-controls={openKey === SORT_KEY ? menuId : undefined}
            onClick={() => toggleMenu(SORT_KEY)}
            className={cx(FDD, "ms-auto max-900:ms-0")}
          >
            <span className="text-sapil-muted">{t("catalog.sortLabel")}</span> {sortLabel}
            <Chevron />
          </button>
        ) : null}
      </div>
      {countLabel ? (
        <span
          aria-live="polite"
          // Phones: under the filter chips when there are filters; beside the sort otherwise (search).
          className={cx("order-2 ms-auto text-[13px] tabular-nums [transition:color_.2s]", "text-sapil-muted", shown.length > 0 && "max-900:ms-0 max-900:w-full max-900:order-3")}
        >
          {countLabel}
        </span>
      ) : null}
      {active.length ? (
        // On the filters' line (owner 2026-12-31: a second line looked bad), before the count; phones: own line.
        <div className="order-1 flex flex-wrap gap-[6px] items-center max-900:w-full max-900:order-4">
          {active.map((a) => (
            <button
              key={`${a.key}:${a.value}`}
              type="button"
              aria-label={t("catalog.removeFilter", { label: a.label })}
              onClick={() => onToggle(a.key, a.value)}
              className="inline-flex items-center gap-[6px] h-[30px] ps-[12px] pe-[10px] rounded-full bg-sapil-accent-soft text-sapil-accent text-[13px] font-[500] hover:bg-sapil-accent hover:text-sapil-white"
            >
              {a.label}
              <span aria-hidden="true" className="text-[15px] opacity-70">
                ×
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={onClearAll}
            className="font-[500] text-[13px] border-b border-current pb-[1px] [transition:color_.18s] hover:text-sapil-accent"
          >
            {t("catalog.clearAll")}
          </button>
        </div>
      ) : null}
      {openKey ? (
        <div
          ref={menuRef}
          id={menuId}
          style={menuStyle}
          className="absolute top-[calc(100%-8px)] z-[30] min-w-[260px] max-w-[min(340px,calc(100vw-32px))] bg-sapil-white rounded-[20px] p-[8px] shadow-[0_2px_4px_rgba(60,45,30,.06),0_24px_48px_-16px_rgba(60,45,30,.3)]"
        >
          {openKey === SORT_KEY ? (
            <div className="flex flex-col max-h-[340px] overflow-y-auto">
              {sorts.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={s.value === sort}
                  onClick={() => {
                    onSort(s.value);
                    close(true);
                  }}
                  className={cx(OPT, "[&>i]:rounded-full")}
                >
                  <i>
                    <Tick />
                  </i>
                  {s.label}
                </button>
              ))}
            </div>
          ) : openFacet ? (
            <>
              <div className="flex flex-col max-h-[340px] overflow-y-auto">
                {openFacet.options.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={openFacet.selected.includes(o.value)}
                    onClick={() => onToggle(openFacet.key, o.value)}
                    className={cx(OPT, "[&>i]:rounded-[6px]")}
                  >
                    <i>
                      <Tick />
                    </i>
                    {o.label}
                    {o.count != null ? <small className="ms-auto text-[13px] text-sapil-muted">{o.count}</small> : null}
                  </button>
                ))}
              </div>
              {openFacet.selected.length ? (
                <button
                  type="button"
                  onClick={() => onClearFacet(openFacet.key)}
                  className="block mt-[6px] mx-[12px] mb-[8px] font-[500] text-[14px] border-b border-current pb-[2px] hover:text-sapil-accent"
                >
                  {t("catalog.clearFacet", { facet: openFacet.title.toLowerCase() })}
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
