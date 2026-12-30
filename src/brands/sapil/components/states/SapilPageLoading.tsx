"use client";

import { SkeletonBlock, SkeletonLine, useSlowLoad } from "@/components/ui/Skeleton";
import { SapilRoot } from "../../ui/SapilRoot";
import { cx } from "../../ui/shared";
import { useHasSapilCopy, useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { PageLoadingLabelKey } from "@/components/ui/PageLoading";
import type { MessageKey } from "@/lib/i18n/messages";

/**
 * Sapil's `PageLoading` (QA-102, the owner: no spinner, no GIF, no "LOADING…" caps, no brand loading
 * moment): blocks shaped like what is coming, in Sapil's tokens, sweeping like the buttons' busy
 * state (still with reduced motion), so nothing jumps when the content lands. The shared skeleton
 * pieces (`@/components/ui/Skeleton`) with Sapil's sizes, corners and sand colour.
 *
 * Screen readers hear the route's line in the page's language (aria-busy + status). Session and
 * redirect states load no content: one quiet status line instead of a skeleton. After 8 s a calm
 * "Try again". Some fallbacks render outside the Sapil shell (sign-in pages), so it brings its own
 * Sapil root; there (no Sapil copy) the shared wording is used.
 */
const LABELS: Record<PageLoadingLabelKey, SapilCopyKey> = {
  page: "common.loading",
  session: "common.loadingSession",
  redirecting: "common.loadingRedirecting",
  savedItems: "common.loadingSavedItems",
  wishlist: "common.loadingWishlist",
  order: "common.loadingOrder",
  orderLookup: "common.loadingOrderLookup",
};

/** Sapil's sand blocks (the shared sweep runs over them). */
const SAND = "!bg-sapil-sand";

function Block({ className }: { className: string }) {
  return <SkeletonBlock className={cx(SAND, className)} />;
}

function Line({ className }: { className?: string }) {
  return <SkeletonLine className={cx(SAND, "!rounded-[6px]", className ?? "w-full")} />;
}

/** One bag line, sized like Sapil's BagLine (72px tile, serif name, stepper, price). */
export function SapilSkeletonBagLine() {
  return (
    <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-[14px] border-b border-sapil-line py-[16px] last:border-b-0">
      <Block className="aspect-square !rounded-sapil-sm" />
      <div className="flex min-w-0 flex-col gap-[8px]">
        <Line className="h-[18px] w-3/5" />
        <Line className="h-[12px] w-2/5" />
        <Block className="mt-[2px] h-[36px] w-[96px] !rounded-full" />
      </div>
      <Line className="h-[16px] w-[64px]" />
    </div>
  );
}

function Row() {
  return (
    <div className="flex items-center gap-[16px] border-b border-sapil-line py-[16px] last:border-b-0">
      <Block className="size-[56px] shrink-0 !rounded-sapil-sm" />
      <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
        <Line className="h-[14px] w-2/5" />
        <Line className="h-[12px] w-1/4" />
      </div>
      <Line className="h-[14px] w-[64px]" />
    </div>
  );
}

function Field() {
  return (
    <div className="flex flex-col gap-[8px]">
      <Line className="h-[12px] w-[96px]" />
      <Block className="h-[46px] w-full !rounded-[14px]" />
    </div>
  );
}

function Card() {
  return (
    <div className="flex flex-col gap-[10px]">
      <Block className="aspect-[4/5] w-full !rounded-[20px]" />
      <Line className="h-[16px] w-3/4" />
      <Line className="h-[14px] w-1/3" />
    </div>
  );
}

const PANEL = "rounded-[24px] bg-sapil-white px-[24px] py-[6px] max-900:rounded-[20px] max-900:px-[16px]";

export function SapilPageLoading({
  labelKey = "page",
  fill = false,
  shape = "page",
  lines,
}: {
  /** The route's English wording: not shown (the language files word it, by `labelKey`). */
  label?: string;
  labelKey?: PageLoadingLabelKey;
  fill?: boolean;
  shape?: "page" | "bag" | "list" | "form" | "grid";
  /** For "bag": how many lines the bag holds (from the cart badge), capped at 4. */
  lines?: number;
}) {
  const hasSapilCopy = useHasSapilCopy();
  const t = useSapilCopy();
  const shared = useShopCopy();
  const slow = useSlowLoad();
  // Outside the Sapil shell the shared line for the same route, in the page's language (never the
  // English `label`).
  const text = hasSapilCopy ? t(LABELS[labelKey] ?? "common.loading") : shared(`loadingLabel.${labelKey}` as MessageKey);
  const retry = slow ? (
    <p className="mt-[20px] text-center text-[14px] text-sapil-ink-2">
      <button type="button" className="underline underline-offset-[3px] hover:text-sapil-accent" onClick={() => window.location.reload()}>
        {hasSapilCopy ? t("common.tryAgain") : shared("tryAgain")}
      </button>
    </p>
  ) : null;

  // Nothing to draw yet: one quiet line, not a page of blocks.
  if (labelKey === "session" || labelKey === "redirecting") {
    return (
      <SapilRoot role="status" aria-live="polite" aria-busy="true" className="flex w-full flex-col items-center px-sapil-gut py-[40px]">
        <p className="text-[14px] text-sapil-ink-2">{text}</p>
        <Block className="mt-[12px] h-[4px] w-[160px] !rounded-full" />
        {retry}
      </SapilRoot>
    );
  }

  const rows = Math.max(1, Math.min(4, lines ?? 3));
  return (
    <SapilRoot
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cx("w-full px-sapil-gut pt-[32px] pb-[64px] text-sapil-ink", fill ? "min-h-[70vh] flex-1" : "min-h-[50vh]")}
    >
      <span className="sr-only">{text}</span>
      <div className="mx-auto w-full max-w-[1280px]">
        {shape === "bag" ? (
          <>
            <Line className="mb-[24px] h-[44px] w-[220px]" />
            <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-start gap-[56px] max-900:grid-cols-[minmax(0,1fr)] max-900:gap-[20px]">
              <div className={PANEL}>
                {Array.from({ length: rows }, (_, index) => (
                  <SapilSkeletonBagLine key={index} />
                ))}
              </div>
              <div className="flex flex-col gap-[12px] rounded-[28px] bg-sapil-white p-[28px] max-900:rounded-[20px] max-900:p-[20px]">
                <Line className="mb-[4px] h-[20px] w-[160px]" />
                <Line className="h-[14px]" />
                <Line className="h-[14px]" />
                <Line className="h-[22px] w-2/3" />
                <Block className="mt-[8px] h-[52px] w-full !rounded-[16px]" />
              </div>
            </div>
          </>
        ) : shape === "list" ? (
          <>
            <Line className="mb-[24px] h-[32px] w-[220px]" />
            <div className={PANEL}>
              {Array.from({ length: 4 }, (_, index) => (
                <Row key={index} />
              ))}
            </div>
          </>
        ) : shape === "form" ? (
          <div className="mx-auto flex max-w-[28rem] flex-col gap-[20px]">
            <Line className="mx-auto h-[32px] w-[200px]" />
            <Field />
            <Field />
            <Block className="h-[52px] w-full !rounded-[16px]" />
          </div>
        ) : shape === "grid" ? (
          <div className="grid grid-cols-4 gap-x-[24px] gap-y-[36px] max-900:grid-cols-2 max-900:gap-x-[12px]">
            {Array.from({ length: 8 }, (_, index) => (
              <Card key={index} />
            ))}
          </div>
        ) : (
          <>
            <Line className="mb-[24px] h-[40px] w-[260px]" />
            <div className={PANEL}>
              {Array.from({ length: 3 }, (_, index) => (
                <Row key={index} />
              ))}
            </div>
          </>
        )}
        {retry}
      </div>
    </SapilRoot>
  );
}
