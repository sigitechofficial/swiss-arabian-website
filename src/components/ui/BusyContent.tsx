"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { formatMoney } from "@/lib/format/money";

/**
 * Loading without status words (QA-72). While the bag syncs, is checked or an action runs, a
 * button keeps its own label and an amount keeps the last known figure; a light sweep moves across
 * them, so the wait reads as "working", never as frozen "Updating…" text. Screen readers hear
 * the status instead (`status`, a polite live region). The button itself is disabled and
 * `aria-busy` by the caller: `busyButtonProps(busy)`.
 * Reduced motion: no sweep, a slow opacity pulse.
 */

/** On a dark (copper) button: a soft light band. */
const sweepOnDark =
  "pointer-events-none absolute inset-0 animate-mega-shimmer bg-[length:250%_100%] bg-[linear-gradient(100deg,transparent_30%,color-mix(in_oklab,white_28%,transparent)_50%,transparent_70%)] motion-reduce:animate-busy-pulse motion-reduce:bg-none motion-reduce:bg-[color-mix(in_oklab,white_14%,transparent)]";

/** Over a label of any colour: a band of the text's own colour (light text → light band). */
const sweepOnLabel =
  "pointer-events-none absolute inset-0 animate-mega-shimmer bg-[length:250%_100%] bg-[linear-gradient(100deg,transparent_30%,color-mix(in_oklab,currentColor_35%,transparent)_50%,transparent_70%)] motion-reduce:animate-busy-pulse motion-reduce:bg-none motion-reduce:bg-[color-mix(in_oklab,currentColor_15%,transparent)]";

/** On a light surface (an amount on white or cream): a stronger light band over the ink. */
const sweepOnLight =
  "pointer-events-none absolute inset-0 animate-mega-shimmer bg-[length:250%_100%] bg-[linear-gradient(100deg,transparent_30%,color-mix(in_oklab,white_70%,transparent)_50%,transparent_70%)] motion-reduce:animate-busy-pulse motion-reduce:bg-none motion-reduce:bg-[color-mix(in_oklab,white_40%,transparent)]";

/**
 * The last value that was known: while a new one is worked out (`value` null) it keeps the previous
 * one, and says it is stale. Null only before the first value arrives.
 */
export function useLastKnown<T>(value: T | null | undefined): { value: T | null; stale: boolean } {
  const [last, setLast] = useState<T | null>(value ?? null);
  if (value != null && !Object.is(value, last)) setLast(value);
  return { value: value ?? last, stale: value == null };
}

/** Just the sweep, for a custom amount or button (its box must be `relative overflow-hidden`). */
export function BusySweep({ tone = "light" }: { tone?: "light" | "dark" }) {
  return <span className={tone === "dark" ? sweepOnDark : sweepOnLight} data-testid="busy-sweep" aria-hidden="true" />;
}

/** `aria-busy` while `busy` (the caller also sets `disabled`). */
export function busyButtonProps(busy: boolean) {
  return { "aria-busy": busy || undefined };
}

/** Add to a button that holds a BusyLabel: the sweep then crosses the whole button. */
export const busyButtonClass = "relative overflow-hidden";

/**
 * One polite live region per page (J-UX7): a busy button's status is spoken from there, outside every
 * button. In ARIA a button's children are presentational, so a live region inside a button is
 * pruned by some screen readers and its status never heard. A button inside a modal dialog
 * (`<dialog>.showModal()` makes the rest of the page inert, a live region there included) speaks
 * from that dialog's own region instead. Each region exists while a busy label uses it.
 */
export const BUSY_STATUS_ATTRIBUTE = "data-busy-status";
const REGION_SELECTOR = `:scope > [${BUSY_STATUS_ATTRIBUTE}]`;

const regionUsers = new WeakMap<Element, number>();
const regionListeners = new Set<() => void>();

function regionChanged(): void {
  for (const listener of regionListeners) listener();
}

/** Where a busy label's status is spoken from: its modal dialog, or the page. */
function regionHost(anchor: Element): Element {
  return anchor.closest("dialog") ?? document.body;
}

function claimBusyStatusRegion(host: Element): void {
  regionUsers.set(host, (regionUsers.get(host) ?? 0) + 1);
  if (host.querySelector(REGION_SELECTOR)) return;
  const region = document.createElement("div");
  region.setAttribute(BUSY_STATUS_ATTRIBUTE, "");
  region.className = "sr-only";
  // role="status" is a polite live region on its own.
  region.setAttribute("role", "status");
  host.appendChild(region);
  regionChanged();
}

function releaseBusyStatusRegion(host: Element): void {
  const users = Math.max(0, (regionUsers.get(host) ?? 0) - 1);
  regionUsers.set(host, users);
  if (users > 0) return;
  host.querySelector(REGION_SELECTOR)?.remove();
  regionChanged();
}

function subscribeToRegion(listener: () => void): () => void {
  regionListeners.add(listener);
  return () => regionListeners.delete(listener);
}

/** Says `status` from the label's region while `busy`; nothing inside the button itself. */
function BusyStatus({ busy, status }: { busy: boolean; status: string }) {
  // A hidden anchor finds the label's host (a modal dialog or the page); it adds nothing to the
  // button's name. The region exists before the first status, so the first one is announced too.
  const anchor = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const host = anchor.current ? regionHost(anchor.current) : document.body;
    claimBusyStatusRegion(host);
    return () => releaseBusyStatusRegion(host);
  }, []);
  const region = useSyncExternalStore(
    subscribeToRegion,
    () => (anchor.current ? regionHost(anchor.current).querySelector(REGION_SELECTOR) : null),
    () => null,
  );
  return (
    <>
      <span ref={anchor} hidden />
      {region && busy ? createPortal(<span>{status}</span>, region) : null}
    </>
  );
}

/**
 * A button's own label (unchanged while busy) with a moving sweep. `fill`: the sweep crosses the
 * whole button (the button carries `busyButtonClass` or is otherwise `relative overflow-hidden`);
 * otherwise it crosses the label only, tinted from the text colour, so it suits any button.
 */
export function BusyLabel({
  busy,
  status,
  children,
  className,
  fill = false,
}: {
  busy: boolean;
  /** What screen readers hear while busy ("Updating bag"). */
  status: string;
  children: ReactNode;
  className?: string;
  fill?: boolean;
}) {
  const statusLine = <BusyStatus busy={busy} status={status} />;
  if (fill) {
    return (
      <>
        {className ? <span className={className}>{children}</span> : children}
        {busy ? <span className={sweepOnDark} data-testid="busy-sweep" aria-hidden="true" /> : null}
        {statusLine}
      </>
    );
  }
  return (
    <>
      <span className={`relative inline-flex min-w-0 items-center justify-center gap-[inherit] overflow-hidden ${className ?? ""}`}>
        {children}
        {busy ? <span className={sweepOnLabel} data-testid="busy-sweep" aria-hidden="true" /> : null}
      </span>
      {statusLine}
    </>
  );
}

/**
 * An amount that keeps its last known figure while a new one is worked out (sweep over it), or a
 * bar of the same width before the first one arrives. Tabular figures: no width jump when the new
 * figure lands.
 */
export function BusyAmount({
  amount,
  currency,
  busy = false,
  status,
  className,
  format = formatMoney,
}: {
  amount: number | null | undefined;
  currency: string | null | undefined;
  busy?: boolean;
  status?: string;
  className?: string;
  /** The brand's money format (Sapil passes its own). */
  format?: (amount: number, currency: string) => string;
}) {
  const known = useLastKnown(amount != null && currency ? `${amount}|${currency}` : null);
  const [shownAmount, shownCurrency] = known.value ? known.value.split("|") : [];
  const working = busy || known.stale;
  return (
    <span className={`relative inline-block overflow-hidden tabular-nums ${className ?? ""}`}>
      {known.value ? (
        <bdi dir="ltr">{format(Number(shownAmount), shownCurrency)}</bdi>
      ) : (
        <span className="inline-block h-[1em] w-[5.5em] rounded-[2px] bg-[var(--cream-2)] align-middle" aria-hidden="true" />
      )}
      {working ? <span className={sweepOnLight} data-testid="busy-sweep" aria-hidden="true" /> : null}
      {status ? (
        <span className="sr-only" role="status">
          {working ? status : ""}
        </span>
      ) : null}
    </span>
  );
}

/**
 * A totals block whose figures have not arrived yet: placeholder rows the size of the real ones,
 * sweeping, instead of an "Updating…" line (QA-72). The last row stands for the total.
 */
export function BusyRows({ rows = 3, status, className }: { rows?: number; status: string; className?: string }) {
  return (
    <div className={`flex flex-col gap-3 ${className ?? ""}`} data-testid="busy-rows">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center justify-between gap-4" aria-hidden="true">
          <span className={`relative h-[0.9em] overflow-hidden rounded-[2px] bg-[var(--cream-2)] ${index === rows - 1 ? "w-[4.5em]" : "w-[6.5em]"}`}>
            <span className={sweepOnLight} />
          </span>
          <span className={`relative h-[0.9em] overflow-hidden rounded-[2px] bg-[var(--cream-2)] ${index === rows - 1 ? "w-[6em]" : "w-[4.5em]"}`}>
            <span className={sweepOnLight} />
          </span>
        </div>
      ))}
      <span className="sr-only" role="status">
        {status}
      </span>
    </div>
  );
}
