"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { EMPTY_PLAN_PRODUCT_FILTER, filterPlanProducts, type PlanProductFilter } from "../utils/planProductFilters";
import { PlanProductFilters } from "./PlanProductFilters";
import { useId, useMemo, useState } from "react";
import { toastFailure, toastSuccess } from "@/components/ui/Toaster";
import { useApiQuery } from "@/lib/api/queryHooks";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { accountPrimaryCta } from "@/styles/accountChrome";
import { changeSelectionMode, listPlanProducts } from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import type { SubscriptionAudience, SubscriptionSelectionMode } from "../types/subscription.types";
import { FragranceThumb, SubscriptionSheet } from "./SubscriptionSheet";
import { BusyLabel } from "@/components/ui/BusyContent";
import { photoCorner } from "@/styles/productCard";

type Props = {
  open: boolean;
  onClose: () => void;
  subscriptionId: string;
  zoneCode: string;
  planCode: string;
  current: SubscriptionSelectionMode;
  audience: SubscriptionAudience | null;
  /** How many fragrances Pick my own takes (the market setting). */
  queueLimit: number | null;
  /** The next box's charge date, already formatted for the reader (null when not scheduled). */
  nextBoxDate: string | null;
  /** The months the picks go to, in order, named for the reader ("May", "June", …). */
  pickMonths: string[];
  /** Fragrances already sent (or set) in months that can't change, with that month's name. */
  sent: ReadonlyArray<{ variantId: string; month: string }>;
  onSaved: () => Promise<void>;
};

/**
 * U132: change how this subscription's fragrances are chosen. Explains both ways and from which
 * box the change starts. Choosing Pick my own from Surprise me means choosing fragrances first:
 * they are saved with the switch (one request), so a customer can't end up on Pick my own with
 * nothing to send. A sheet from the bottom on phones, from the side on larger screens.
 */
export function FragranceChoiceSheet(props: Props) {
  const t = useShopCopy();
  return (
    <SubscriptionSheet open={props.open} onClose={props.onClose} title={t("subs.choice.title")}>
      <FragranceChoiceBody {...props} />
    </SubscriptionSheet>
  );
}

function FragranceChoiceBody({
  subscriptionId,
  zoneCode,
  planCode,
  current,
  audience,
  queueLimit,
  nextBoxDate,
  pickMonths,
  sent,
  onSaved,
  onClose,
}: Props) {
  const t = useShopCopy();
  const groupId = useId();
  const surpriseOffered = audience !== null;
  const [chosenMode, setChosenMode] = useState<SubscriptionSelectionMode>(current);
  const [picks, setPicks] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // Pick my own from Surprise me: the customer chooses fragrances here, saved with the switch.
  const choosing = chosenMode === "QUEUE" && current === "SURPRISE";
  const products = useApiQuery(
    subscriptionKeys.products(planCode, zoneCode, audience ?? ""),
    () => listPlanProducts(planCode, zoneCode, audience ?? undefined),
    { enabled: choosing },
  );
  // P1: search, family and sort; picks stay whatever the list shows.
  const [pickerFilter, setPickerFilter] = useState<PlanProductFilter>(EMPTY_PLAN_PRODUCT_FILTER);
  const shownProducts = useMemo(
    () => filterPlanProducts(products.data ?? [], pickerFilter),
    [products.data, pickerFilter],
  );
  // As many picks as months are left this year (and no more than the market allows).
  const limit = Math.min(queueLimit ?? 0, pickMonths.length);
  const sentMonth = new Map(sent.map((row) => [row.variantId, row.month]));
  const changed = chosenMode !== current;
  const ready = changed && (!choosing || (picks.length > 0 && picks.length <= limit));

  function toggle(variantId: string) {
    setPicks((list) =>
      list.includes(variantId) ? list.filter((id) => id !== variantId) : list.length >= limit ? list : [...list, variantId],
    );
  }

  async function save() {
    if (!ready || busy) return;
    setBusy(true);
    try {
      await changeSelectionMode(subscriptionId, zoneCode, chosenMode, choosing ? picks : undefined);
      await onSaved();
      toastSuccess(chosenMode === "QUEUE" ? t("subs.choice.savedQueue") : t("subs.choice.savedSurprise"));
      onClose();
    } catch (err) {
      toastFailure(getUserFacingErrorMessage(err, t("subs.detail.modeFailed"), t), { inline: false });
    } finally {
      setBusy(false);
    }
  }

  const option = (mode: SubscriptionSelectionMode, title: string, text: string) => (
    <label
      key={mode}
      className={`flex cursor-pointer items-start gap-3 rounded-[16px] border p-4 ${chosenMode === mode ? "border-[#8E4636] bg-[#FBF5F1]" : "border-[#E6DCCB] bg-white"}`}
    >
      <input
        type="radio"
        name={groupId}
        className="mt-1 size-4 shrink-0 accent-[#8E4636]"
        checked={chosenMode === mode}
        onChange={() => setChosenMode(mode)}
      />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2 text-body font-semibold text-[#2B1D17]">
          {title}
          {current === mode ? (
            <span className="rounded-full bg-[#F3EBDA] px-2 py-0.5 text-caption font-semibold text-[#6E5A50]">{t("subs.choice.current")}</span>
          ) : null}
        </span>
        <span className="text-label leading-[1.5] text-[#5A463C]">{text}</span>
      </span>
    </label>
  );

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label={t("subs.choice.title")} className="flex flex-col gap-3">
        {surpriseOffered ? option("SURPRISE", t("subs.mode.surprise"), t("subs.choice.surpriseText")) : null}
        {option("QUEUE", t("subs.mode.queue"), t("subs.choice.queueText", { count: limit }))}
      </div>

      {changed ? (
        <p className="m-0 rounded-[12px] bg-[#F8F4EC] px-3.5 py-3 text-label leading-[1.5] text-[#2B1D17]">
          {nextBoxDate ? t("subs.choice.startsOn", { date: nextBoxDate }) : t("subs.choice.startsNext")}
        </p>
      ) : null}

      {choosing ? (
        <section className="flex flex-col gap-3" aria-label={t("subs.choice.pickTitle")}>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="m-0 text-body font-semibold text-[#2B1D17]">{t("subs.choice.pickTitle")}</h3>
            <span className="text-label tabular-nums text-[#6E5A50]">{t("subs.choice.chosenCount", { chosen: picks.length, limit })}</span>
          </div>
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
              const full = !picked && picks.length >= limit;
              // Already sent this year: one place in the list, so it can't be picked again.
              const alreadySent = sentMonth.get(item.variantId) ?? null;
              return (
                <li key={item.variantId} className={`flex items-center gap-3 ${photoCorner} border border-[#E6DCCB] bg-white p-2.5`}>
                  <FragranceThumb imageUrl={item.imageUrl} />
                  <span className="min-w-0 flex-1 text-body-sm font-semibold leading-[1.35] break-words text-[#2B1D17]">{titleWords(item.name)}</span>
                  {alreadySent ? (
                    <span className="shrink-0 rounded-full bg-[#F3EBDA] px-3 py-2 text-caption font-semibold text-[#6E5A50]">
                      {t("subs.choice.sentIn", { month: alreadySent })}
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={picked}
                      aria-label={picked ? t("subs.choice.removePick", { name: item.name, month: pickMonths[position] ?? "" }) : t("subs.choice.addPick", { name: item.name })}
                      disabled={full}
                      onClick={() => toggle(item.variantId)}
                      className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-3.5 text-caption font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${picked ? "border-[#2B1D17] bg-[#2B1D17] text-white" : "border-[#2B1D17] bg-white text-[#2B1D17]"}`}
                    >
                      {picked ? pickMonths[position] : full ? t("subs.choice.full") : t("subs.choice.add")}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* Only once a different way is chosen: nothing to switch to before that. */}
      {changed ? (
        <div className="sticky bottom-0 flex flex-col gap-2 bg-white pt-2 pb-1">
          <button aria-busy={Boolean(busy) || undefined} type="button" className={`${accountPrimaryCta} w-full disabled:opacity-60`} disabled={!ready || busy} onClick={() => void save()}>
            <BusyLabel busy={Boolean(busy)} status={t("subs.choice.saving")}>{chosenMode === "QUEUE"
                ? t("subs.choice.switchToQueue")
                : t("subs.choice.switchToSurprise")}</BusyLabel>
          </button>
          {choosing && picks.length === 0 ? (
            <p className="m-0 text-center text-caption text-[#6E5A50]">{t("subs.choice.pickAtLeastOne")}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
