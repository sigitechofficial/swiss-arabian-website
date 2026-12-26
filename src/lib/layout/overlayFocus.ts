/**
 * Moving focus and showing a list's row inside an overlay, without the browser scrolling anything
 * but that list.
 *
 * A sheet gets its focus while it still waits below the screen. The browser then "brought it into
 * view" by scrolling the dialog round it, up to the sheet's own height, while the sheet slid up as
 * well: it shot past its place and dropped back (owner, 2026-12-26).
 */
export function focusInOverlay(element: HTMLElement | null | undefined): void {
  element?.focus({ preventScroll: true });
}

/** Shows a row of a list: in an overlay only the list's own box scrolls; elsewhere the page may too. */
export function showRow(row: HTMLElement | null | undefined): void {
  if (!row) return;
  const dialog = row.closest("dialog");
  if (!dialog) {
    row.scrollIntoView({ block: "nearest" });
    return;
  }
  for (let box = row.parentElement; box && box !== dialog; box = box.parentElement) {
    if (!/^(auto|scroll)$/.test(getComputedStyle(box).overflowY)) continue;
    const view = box.getBoundingClientRect();
    const line = row.getBoundingClientRect();
    if (line.top < view.top) box.scrollTop -= view.top - line.top;
    else if (line.bottom > view.bottom) box.scrollTop += line.bottom - view.bottom;
    return;
  }
}
