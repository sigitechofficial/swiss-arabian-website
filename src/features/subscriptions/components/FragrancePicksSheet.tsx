"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { EMPTY_PLAN_PRODUCT_FILTER, filterPlanProducts, type PlanProductFilter } from "../utils/planProductFilters";
import { PlanProductFilters } from "./PlanProductFilters";
import { useMemo, useState } from "react";
import { toastFailure, toastSuccess } from "@/components/ui/Toaster";
import { useApiQuery } from "@/lib/api/queryHooks";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { accountPrimaryCta } from "@/styles/accountChrome";
import { listPlanProducts, replaceSubscriptionQueue } from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import type { SubscriptionAudience, SubscriptionQueueItem } from "../types/subscription.types";
import { lockedCycle } from "../utils/subscriptionErrors";
import { FragranceThumb, SubscriptionSheet } from "./SubscriptionSheet";
import { BusyLabel } from "@/components/ui/BusyContent";
import { photoCorner } from "@/styles/productCard";

type Props = {
  open: boolean;
  onClose: () => void;
  subscriptionId: string;
  zoneCode: string;
  planCode: string;
  audience: SubscriptionAudience | null;
  /** The longest list the market allows (the setting). */
  queueLimit: number | null;
  /** Items at the start of the saved list that are boxes already sent: they are kept as they are
   * (from year 2 on the list holds only the picks to come: 0). */
  lockedItems: number;
  /** The saved list in month order. */
  saved: SubscriptionQueueItem[];
  /** Each list position's month, named for the reader: index 0 is position 1 ("April"). Skipped
   * months are left out, so each name is the month that position's fragrance is sent in. */
  positionMonths: string[];
  /** This year's boxes that can't change (charged or paid), in order: what each one held and its
   * status for the reader ("Paid"). They take the first `positionMonths`. */
  lockedBoxes: ReadonlyArray<{ month: string; name: string | null; imageUrl: string | null; status: string }>;
  /** Fragrances already sent this year, with their month: each can be picked once a year. */
  sent: ReadonlyArray<{ variantId: string; month: string }>;
  onSaved: () => Promise<void>;
};

/**
 * U137: the customer's Pick my own list, month by month, in one place: the months already paid or
 * skipped (shown, not changeable), the picks for the months left (move to an earlier or later
 * month, remove) and the plan's fragrances to add, with photos. Saved as one list.
 */
export function FragrancePicksSheet(props: Props) {
  const t = useShopCopy();
  return (
    <SubscriptionSheet open={props.open} onClose={props.onClose} title={t("subs.picks.title")}>
      {/* A fresh draft from the saved list each time the sheet opens. */}
      {props.open ? <PicksBody {...props} /> : null}
    </SubscriptionSheet>
  );
}

function PicksBody({
  subscriptionId,
  zoneCode,
  planCode,
  audience,
  queueLimit,
  lockedItems,
  saved,
  positionMonths,
  lockedBoxes,
  sent,
  onSaved,
  onClose,
}: Props) {
  const t = useShopCopy();
  const locked = saved.filter((item) => item.position <= lockedItems);
  const savedPicks = saved.filter((item) => item.position > lockedItems).map((item) => item.variantId);
  const [picks, setPicks] = useState<string[]>(savedPicks);
  const [busy, setBusy] = useState(false);
  const products = useApiQuery(
    subscriptionKeys.products(planCode, zoneCode, audience ?? ""),
    () => listPlanProducts(planCode, zoneCode, audience ?? undefined),
  );
  // P1: search, family and sort; picks stay whatever the list shows.
  const [pickerFilter, setPickerFilter] = useState<PlanProductFilter>(EMPTY_PLAN_PRODUCT_FILTER);
  const shownProducts = useMemo(
    () => filterPlanProducts(products.data ?? [], pickerFilter),
    [products.data, pickerFilter],
  );
  // One fragrance per month left this year, and never more than the market's list allows.
  const max = Math.max(0, Math.min(queueLimit ?? 0, positionMonths.length) - lockedBoxes.length);
  const monthOfPick = (index: number) => positionMonths[lockedBoxes.length + index] ?? "";
  const lockedMonth = new Map([
    ...locked.map((item) => [item.variantId, positionMonths[item.position - 1] ?? ""] as const),
    ...sent.map((box) => [box.variantId, box.month] as const),
  ]);
  const changed = picks.length !== savedPicks.length || picks.some((id, index) => id !== savedPicks[index]);
  const open = max - picks.length;

  const info = (variantId: string) => {
    const product = products.data?.find((item) => item.variantId === variantId);
    const row = saved.find((item) => item.variantId === variantId);
    return {
      name: product?.name ?? row?.name ?? row?.sku ?? variantId,
      imageUrl: product?.imageUrl ?? row?.imageUrl ?? null,
    };
  };

  function move(index: number, direction: -1 | 1) {
    setPicks((list) => {
      const next = index + direction;
      if (next < 0 || next >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[next]] = [copy[next]!, copy[index]!];
      return copy;
    });
  }

  function toggle(variantId: string) {
    setPicks((list) =>
      list.includes(variantId) ? list.filter((id) => id !== variantId) : list.length >= max ? list : [...list, variantId],
    );
  }

  async function save() {
    if (!changed || busy || picks.length < 1) return;
    setBusy(true);
    try {
      await replaceSubscriptionQueue(subscriptionId, zoneCode, [...locked.map((item) => item.variantId), ...picks]);
      await onSaved();
      toastSuccess(t("subs.picks.saved"));
      onClose();
    } catch (err) {
      const month = lockedCycle(err);
      if (month != null) {
        // A month was charged meanwhile: the page reloads with what is locked now.
        await onSaved();
        toastFailure(t("subs.detail.cycleLocked", { month }), { inline: false });
        onClose();
      } else {
        toastFailure(getUserFacingErrorMessage(err, t("subs.detail.queueFailed"), t), { inline: false });
      }
    } finally {
      setBusy(false);
    }
  }

  const iconButton =
    "grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-[#E6DCCB] bg-white text-[#2B1D17] disabled:cursor-not-allowed disabled:opacity-35";

  return (
    <div className="flex flex-col gap-5">
      <p className="m-0 text-label leading-[1.5] text-[#5A463C]">{t("subs.picks.intro")}</p>

      <section className="flex flex-col gap-3" aria-labelledby="picks-boxes">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="picks-boxes" className="m-0 text-body font-semibold text-[#2B1D17]">{t("subs.picks.boxesTitle")}</h3>
          <span className="text-label tabular-nums text-[#6E5A50]">{t("subs.picks.chosenCount", { chosen: picks.length, max })}</span>
        </div>
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {lockedBoxes.map((box, index) => {
            const listed = locked[index];
            const { name, imageUrl } = listed ? info(listed.variantId) : box;
            return (
              <li key={`locked-${index}`} className={`flex items-center gap-3 ${photoCorner} border border-[#EFE6D8] bg-[#FBF8F2] p-2.5`}>
                <FragranceThumb imageUrl={imageUrl} size="sm" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-caption font-semibold tracking-[0.04em] text-[#6E5A50]">{box.month}</span>
                  <span className="text-body-sm font-semibold leading-[1.35] break-words text-[#2B1D17]">{titleWords(name ?? "")}</span>
                </span>
                <span className="shrink-0 rounded-full bg-[#F3EBDA] px-3 py-1 text-caption font-semibold text-[#6E5A50]">
                  {box.status}
                </span>
              </li>
            );
          })}
          {picks.map((variantId, index) => {
            const { name, imageUrl } = info(variantId);
            return (
              <li key={variantId} className={`flex items-center gap-3 ${photoCorner} border border-[#E6DCCB] bg-white p-2.5`}>
                <FragranceThumb imageUrl={imageUrl} size="sm" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-caption font-semibold tracking-[0.04em] text-[#8E4636]">{monthOfPick(index)}</span>
                  <span className="text-body-sm font-semibold leading-[1.35] break-words text-[#2B1D17]">{titleWords(name ?? "")}</span>
                </span>
                <span className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    className={iconButton}
                    disabled={index === 0}
                    aria-label={t("subs.picks.moveEarlier", { name })}
                    onClick={() => move(index, -1)}
                  >
                    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 10l4-4 4 4" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={index === picks.length - 1}
                    aria-label={t("subs.picks.moveLater", { name })}
                    onClick={() => move(index, 1)}
                  >
                    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 6l4 4 4-4" />
                    </svg>
                  </button>
                  <button type="button" className={iconButton} aria-label={t("subs.picks.remove", { name })} onClick={() => toggle(variantId)}>
                    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                    </svg>
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
        {open > 0 ? (
          <p className="m-0 rounded-[12px] bg-[#F8F4EC] px-3.5 py-3 text-label leading-[1.5] text-[#2B1D17]">
            {t("subs.picks.openMonths", { count: open })}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="picks-add">
        <h3 id="picks-add" className="m-0 text-body font-semibold text-[#2B1D17]">{t("subs.picks.addTitle")}</h3>
        {products.isLoading ? <p className="m-0 text-label text-[#6E5A50]" role="status">{t("subs.club.loadingFragrances")}</p> : null}
        {products.isError ? (
          <p className="m-0 text-label text-[#8E4636]" role="alert">{t("subs.club.fragrancesFailed")}</p>
        ) : null}
        {products.isSuccess ? (
          <PlanProductFilters rows={products.data ?? []} shown={shownProducts.length} value={pickerFilter} onChange={setPickerFilter} />
        ) : null}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {shownProducts.map((item) => {
            const position = picks.indexOf(item.variantId);
            const picked = position >= 0;
            const full = !picked && picks.length >= max;
            const sentIn = lockedMonth.get(item.variantId) ?? null;
            return (
              <li key={item.variantId} className={`flex items-center gap-3 ${photoCorner} border border-[#E6DCCB] bg-white p-2.5`}>
                <FragranceThumb imageUrl={item.imageUrl} />
                <span className="min-w-0 flex-1 text-body-sm font-semibold leading-[1.35] break-words text-[#2B1D17]">{titleWords(item.name)}</span>
                {sentIn ? (
                  <span className="shrink-0 rounded-full bg-[#F3EBDA] px-3 py-2 text-caption font-semibold text-[#6E5A50]">
                    {t("subs.choice.sentIn", { month: sentIn })}
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-pressed={picked}
                    aria-label={picked ? t("subs.choice.removePick", { name: item.name, month: monthOfPick(position) }) : t("subs.choice.addPick", { name: item.name })}
                    disabled={full}
                    onClick={() => toggle(item.variantId)}
                    className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-3.5 text-caption font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${picked ? "border-[#2B1D17] bg-[#2B1D17] text-white" : "border-[#2B1D17] bg-white text-[#2B1D17]"}`}
                  >
                    {picked ? monthOfPick(position) : full ? t("subs.choice.full") : t("subs.choice.add")}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Only once something changed: nothing to save before that. */}
      {changed ? (
        <div className="sticky bottom-0 flex flex-col gap-2 bg-white pt-2 pb-1">
          <button
            aria-busy={Boolean(busy) || undefined}
            type="button"
            className={`${accountPrimaryCta} w-full disabled:opacity-60`}
            disabled={busy || picks.length < 1}
            onClick={() => void save()}
          >
            <BusyLabel busy={Boolean(busy)} status={t("subs.choice.saving")}>{t("subs.picks.save")}</BusyLabel>
          </button>
          {picks.length < 1 ? <p className="m-0 text-center text-caption text-[#6E5A50]">{t("subs.picks.pickAtLeastOne")}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
