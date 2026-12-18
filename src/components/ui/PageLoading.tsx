"use client";

import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  SkeletonBagLine,
  SkeletonBlock,
  SkeletonCard,
  SkeletonField,
  SkeletonLine,
  SkeletonRow,
  useSlowLoad,
} from "./Skeleton";

/**
 * What a route is loading, so the loading line reads in the page's language
 * (`loadingLabel.<key>` in `src/messages`). `label`: a text the page already worded; without
 * either, the general "Loading…" in the page's language.
 */
export type PageLoadingLabelKey =
  | "page"
  | "session"
  | "redirecting"
  | "savedItems"
  | "wishlist"
  | "order"
  | "orderLookup";

type PageLoadingProps = {
  label?: string;
  labelKey?: PageLoadingLabelKey;
  /** Full content area (route/guard loading) — taller than an in-page section. */
  fill?: boolean;
  /**
   * The shape of what is coming (QA-102): blocks laid out like the page, so nothing jumps when it
   * lands. "page" (title and rows) by default; the bag uses "bag", account lists "list", forms
   * "form", catalog grids "grid".
   */
  shape?: "page" | "bag" | "list" | "form" | "grid";
  /** For "bag": how many lines the bag holds (from the cart badge), capped at 4. */
  lines?: number;
};

/**
 * A page loading (QA-102): a content-shaped skeleton with the buttons' sweep, never a spinner, a
 * GIF or "LOADING …" caps. Screen readers hear the label (aria-busy + status). Session and redirect
 * states load no content, so they show one quiet status line instead of a skeleton. After 8 s a calm
 * "Try again" line.
 */
export function PageLoading({ label, labelKey, fill = false, shape = "page", lines }: PageLoadingProps) {
  const t = useShopCopy();
  const slow = useSlowLoad();
  const text = labelKey ? t(`loadingLabel.${labelKey}` as MessageKey) : label ?? t("loadingLabel.page");
  const status = labelKey === "session" || labelKey === "redirecting";
  const retry = slow ? (
    <p className="m-0 mt-4 text-body-sm text-[var(--ink-2)]">
      <button
        type="button"
        className="cursor-pointer border-0 bg-transparent p-0 text-[var(--ink)] underline underline-offset-4"
        onClick={() => window.location.reload()}
      >
        {t("tryAgain")}
      </button>
    </p>
  ) : null;
  if (status) {
    return (
      <div className="flex w-full flex-col items-center px-4 py-10" role="status" aria-live="polite" aria-busy="true">
        <p className="m-0 text-body-sm text-[var(--ink-2)]">{text}</p>
        <SkeletonBlock className="mt-3 h-1 w-40 rounded-full" />
        {retry}
      </div>
    );
  }
  const rows = Math.max(1, Math.min(4, lines ?? 3));
  return (
    <div
      className={`mx-auto w-full max-w-[1200px] px-4 py-8 ${fill ? "min-h-[70vh] flex-1" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">{text}</span>
      {shape === "bag" ? (
        <div className="grid gap-8 min-[861px]:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            <SkeletonLine className="mb-4 h-7 w-40" />
            {Array.from({ length: rows }, (_, index) => (
              <SkeletonBagLine key={index} />
            ))}
          </div>
          <div className="flex flex-col gap-3 rounded-[4px] border border-[var(--line)] p-6">
            <SkeletonLine className="mb-2 h-5 w-32" />
            <SkeletonLine />
            <SkeletonLine />
            <SkeletonLine className="w-2/3" />
            <SkeletonBlock className="mt-3 h-12 w-full rounded-full" />
          </div>
        </div>
      ) : shape === "list" ? (
        <div>
          <SkeletonLine className="mb-4 h-7 w-48" />
          {Array.from({ length: 4 }, (_, index) => (
            <SkeletonRow key={index} />
          ))}
        </div>
      ) : shape === "form" ? (
        <div className="mx-auto flex max-w-[28rem] flex-col gap-5">
          <SkeletonLine className="mx-auto h-7 w-48" />
          <SkeletonField />
          <SkeletonField />
          <SkeletonBlock className="h-12 w-full rounded-full" />
        </div>
      ) : shape === "grid" ? (
        <div className="grid grid-cols-2 gap-4 min-[768px]:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : (
        <div>
          <SkeletonLine className="mb-5 h-8 w-56" />
          {Array.from({ length: 3 }, (_, index) => (
            <SkeletonRow key={index} />
          ))}
        </div>
      )}
      {retry}
    </div>
  );
}
