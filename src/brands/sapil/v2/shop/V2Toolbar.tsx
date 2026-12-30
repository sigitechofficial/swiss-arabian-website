"use client";

import { useEffect, useId, useState } from "react";
import type { ListingToolbarProps } from "../../components/catalog/ListingToolbar";
import { useSapilCopy } from "../../i18n/SapilCopy";

/**
 * The v2 listing bar over the shop's one listing logic (`useSapilListing`'s toolbar: facets, sort, counts):
 * a Filter button that opens the facets as the landing's pill tabs, the chosen filters as removable pills,
 * the count and the sort. Every change goes through the listing's own handlers (the address keeps it).
 */
export function V2Toolbar({ facets, sorts, sort, countLabel, onToggle, onClearFacet, onClearAll, onSort }: ListingToolbarProps) {
  const t = useSapilCopy();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const sortId = useId();
  const chosen = facets.flatMap((f) => f.selected.map((value) => ({ facet: f, value, label: f.options.find((o) => o.value === value)?.label ?? value })));
  const usable = facets.filter((f) => f.options.length > 0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="v2-tb">
      <div className="v2-tb-row">
        {usable.length ? (
          <button type="button" className={`v2-tb-f${open ? " on" : ""}`} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)}>
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M2 4h12M4 8h8M6 12h4" /></svg>
            {chosen.length ? t("shopV2.filterCount", { count: chosen.length }) : t("shopV2.filter")}
          </button>
        ) : (
          <span />
        )}
        {countLabel ? <span className="v2-tb-n" role="status">{countLabel}</span> : <span />}
        <label className="v2-tb-s" htmlFor={sortId}>
          <span>{t("shopV2.sortBy")}</span>
          <select id={sortId} value={sort} onChange={(e) => onSort(e.target.value)}>
            {sorts.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {chosen.length ? (
        <div className="v2-tb-chosen">
          {chosen.map((c) => (
            <button key={`${c.facet.key}:${c.value}`} type="button" onClick={() => onToggle(c.facet.key, c.value)} aria-label={t("shopV2.removeFilter", { name: c.label })}>
              {c.label}
              <span aria-hidden="true">×</span>
            </button>
          ))}
          <button type="button" className="v2-link" onClick={onClearAll}>
            {t("shopV2.clearAll")}
          </button>
        </div>
      ) : null}
      <div id={panelId} className="v2-tb-panel" hidden={!open}>
        {usable.map((f) => (
          <fieldset key={f.key}>
            <legend>
              {f.title}
              {f.selected.length ? (
                <button type="button" className="v2-link" onClick={() => onClearFacet(f.key)}>
                  {t("shopV2.clear")}
                </button>
              ) : null}
            </legend>
            <div className="v2-tb-opts">
              {f.options.map((o) => {
                const on = f.selected.includes(o.value);
                return (
                  <button key={o.value} type="button" aria-pressed={on} className={on ? "on" : undefined} onClick={() => onToggle(f.key, o.value)}>
                    {o.label}
                    {o.count != null ? <em>{o.count}</em> : null}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        <div className="v2-tb-done">
          <button type="button" className="v2-btn" onClick={() => setOpen(false)}>
            {t("shopV2.showResults")}
          </button>
        </div>
      </div>
    </div>
  );
}
