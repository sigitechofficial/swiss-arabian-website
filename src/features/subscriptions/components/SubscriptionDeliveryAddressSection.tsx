"use client";

import { toastFailure, toastSuccess } from "@/components/ui/Toaster";
import { useId, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useApiQuery } from "@/lib/api/queryHooks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { changeSubscriptionAddress, listSubscriptionAddresses } from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import type { SubscriptionDeliveryAddress } from "../types/subscription.types";
import { managementErrorMessage } from "../utils/subscriptionManagement";
import { BusyLabel } from "@/components/ui/BusyContent";

type Props = {
  subscriptionId: string;
  zoneCode: string;
  /** The address card as the page shows it today (name, lines, mobile). */
  current: ReactNode;
  /** The customer may send later boxes elsewhere (open plan, backend says so). */
  canChange: boolean;
  /** The next box's date, already formatted for the page (null when none is planned). */
  nextBoxDate: string | null;
  /** After a change: the page refreshes the agreement and the lists. */
  onChanged: () => Promise<void>;
};

/**
 * Where the boxes go, and (while the plan runs) a way to send later boxes to another of the
 * customer's saved addresses in the market's country. Same rule as staff use; a box already
 * ordered keeps its address. New addresses are added in the address book.
 */
export function SubscriptionDeliveryAddressSection({ subscriptionId, zoneCode, current, canChange, nextBoxDate, onChanged }: Props) {
  const t = useShopCopy();
  const queryClient = useQueryClient();
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addresses = useApiQuery(
    subscriptionKeys.addresses(subscriptionId, zoneCode),
    () => listSubscriptionAddresses(subscriptionId, zoneCode),
    { enabled: open },
  );
  const currentId = addresses.data?.currentAddressId ?? null;
  const selected = choice ?? currentId;
  const others = (addresses.data?.items ?? []).filter((item) => item.id !== currentId);

  async function save() {
    if (!selected || selected === currentId) return;
    setBusy(true);
    setError(null);
    try {
      await changeSubscriptionAddress(subscriptionId, zoneCode, selected);
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.addresses(subscriptionId, zoneCode) });
      await onChanged();
      setOpen(false);
      setChoice(null);
      toastSuccess(t("subs.address.saved"));
    } catch (err) {
      const message = managementErrorMessage(err, t);
      setError(message);
      toastFailure(message, { inline: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-[20px] border border-[#E6DCCB] bg-white p-[22px]">
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="m-0 text-lg font-semibold">
          {t("subs.detail.deliveryAddress")}
        </h2>
        {canChange && !open ? (
          <button
            type="button"
            className="min-h-11 text-sm font-semibold text-[#8E4636] underline"
            onClick={() => {
              setOpen(true);
              setError(null);
            }}
          >
            {t("subs.address.change")}
          </button>
        ) : null}
      </div>
      {current}
      {canChange && !open ? <p className="m-0 text-xs leading-relaxed text-[#6E5A50]">{t("subs.address.editHint")}</p> : null}

      {open ? (
        <div className="flex flex-col gap-3 border-t border-[#F0E8DC] pt-3">
          {addresses.isPending ? <p className="m-0 text-sm text-[#6E5A50]">{t("subs.address.loading")}</p> : null}
          {addresses.isError ? (
            <p role="alert" className="m-0 text-sm text-[#8E2F1F]">
              {t("subs.address.loadFailed")}
            </p>
          ) : null}
          {addresses.data ? (
            others.length === 0 ? (
              <p className="m-0 text-sm text-[#5A463C]">{t("subs.address.noOther")}</p>
            ) : (
              <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                <legend className="mb-1 p-0 text-sm font-semibold">{t("subs.address.sendTo")}</legend>
                {addresses.data.items.map((item) => (
                  <AddressOption
                    key={item.id}
                    item={item}
                    name={`subscription-address-${subscriptionId}`}
                    checked={selected === item.id}
                    isCurrent={item.id === currentId}
                    currentLabel={t("subs.address.current")}
                    onSelect={() => setChoice(item.id)}
                  />
                ))}
              </fieldset>
            )
          ) : null}
          <p className="m-0 text-xs leading-relaxed text-[#6E5A50]">
            {nextBoxDate ? t("subs.address.whenDated", { date: nextBoxDate }) : t("subs.address.when")}
          </p>
          {error ? (
            <p role="alert" className="m-0 text-sm text-[#8E2F1F]">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            {others.length > 0 ? (
              <button
                aria-busy={Boolean(busy) || undefined}
                type="button"
                disabled={busy || !selected || selected === currentId}
                onClick={() => void save()}
                className="inline-flex h-11 items-center rounded-full bg-[#8E4636] px-5 text-sm font-semibold text-white disabled:opacity-50"
              >
                <BusyLabel busy={Boolean(busy)} status={t("subs.address.saving")}>{t("subs.address.save")}</BusyLabel>
              </button>
            ) : null}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setChoice(null);
                setError(null);
              }}
              className="inline-flex h-11 items-center rounded-full border border-[#C9B49C] bg-white px-5 text-sm font-semibold text-[#2B1D17]"
            >
              {t("subs.address.keep")}
            </button>
            <LocaleLink href="/account/addresses" className="text-sm font-semibold text-[#8E4636] underline">
              {t("subs.address.addNew")}
            </LocaleLink>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function AddressOption({
  item,
  name,
  checked,
  isCurrent,
  currentLabel,
  onSelect,
}: {
  item: SubscriptionDeliveryAddress;
  name: string;
  checked: boolean;
  isCurrent: boolean;
  currentLabel: string;
  onSelect: () => void;
}) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-sm ${checked ? "border-[#8E4636] bg-[#FBF6F0]" : "border-[#E6DCCB] bg-white"}`}
    >
      <input id={id} type="radio" name={name} checked={checked} onChange={onSelect} className="mt-1 accent-[#8E4636]" />
      <span className="flex min-w-0 flex-col gap-0.5 leading-relaxed">
        <span className="flex flex-wrap items-center gap-2 font-semibold">
          {item.fullName ? <span dir="auto">{item.fullName}</span> : null}
          {isCurrent ? <span className="rounded-full bg-[#F3EEE6] px-2 py-0.5 text-caption font-semibold text-[#5A463C]">{currentLabel}</span> : null}
        </span>
        <span dir="auto" className="break-words text-[#2B1D17]">
          {[item.line1, item.line2, item.city, item.province].filter(Boolean).join(", ")}
        </span>
        {item.phone ? <bdi className="text-[#6E5A50]">{item.phone}</bdi> : null}
      </span>
    </label>
  );
}
