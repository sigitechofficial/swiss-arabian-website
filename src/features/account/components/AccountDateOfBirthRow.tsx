"use client";

import { CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchCustomerMe } from "@/features/auth/api/auth.service";
import { applyCustomerProfile } from "@/features/auth/lib/applyAuthSession";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { accountBtnGhost, accountBtnPrimary, accountInputClass } from "../constants/accountForm";
import { useUpdateCustomerMe } from "../hooks/useUpdateCustomerMe";
import {
  dateOfBirthProblem,
  formatDateOfBirth,
  latestDateOfBirth,
  type DateOfBirthProblem,
} from "../utils/dateOfBirth";
import { tapArea } from "@/styles/tapArea";
import { BusyLabel } from "@/components/ui/BusyContent";

const PROBLEM_TEXT = {
  REQUIRED: "account.dateOfBirthError.required",
  NOT_A_DATE: "account.dateOfBirthError.notADate",
  IN_FUTURE: "account.dateOfBirthError.inFuture",
  TOO_YOUNG: "account.dateOfBirthError.tooYoung",
  TOO_OLD: "account.dateOfBirthError.tooOld",
} as const satisfies Record<DateOfBirthProblem, string>;

/** Anchor the rewards page links to when it asks for the date of birth. */
export const DATE_OF_BIRTH_ID = "date-of-birth";

/**
 * The signed-in shopper's date of birth on file: a day, null when none, undefined while unknown.
 * A sign-in answer does not carry it; the profile read does, so it is read once when missing.
 */
export function useDateOfBirthOnFile(): string | null | undefined {
  const user = useCurrentUser();
  const unknown = Boolean(user) && user?.dateOfBirth === undefined;
  useEffect(() => {
    if (!unknown) return;
    void fetchCustomerMe()
      .then(applyCustomerProfile)
      .catch(() => undefined);
  }, [unknown]);
  return user ? user.dateOfBirth : undefined;
}

/**
 * The date of birth in My Account (UAE-G658/G659). Asked for when missing (it gives the birthday
 * bonus where the market has one); once on file it is shown, and customer care corrects it.
 */
export function AccountDateOfBirthRow() {
  const t = useShopCopy();
  const locale = useShopLocale();
  const onFile = useDateOfBirthOnFile();
  const updateMe = useUpdateCustomerMe();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (onFile === undefined) return null;
  if (onFile) {
    return (
      <div id={DATE_OF_BIRTH_ID} className="border-b border-sa-border py-5">
        <p className="text-caption font-semibold text-sa-primary">{t("account.dateOfBirth")}</p>
        <p className="mt-1 text-label text-sa-secondary">{formatDateOfBirth(onFile, intlLocale(locale))}</p>
        <p className="mt-1 text-caption text-sa-secondary">{t("account.dateOfBirthLocked")}</p>
      </div>
    );
  }

  if (!editing) {
    return (
      <div id={DATE_OF_BIRTH_ID} className="flex items-start justify-between gap-4 border-b border-sa-border py-5">
        <div className="min-w-0">
          <p className="text-caption font-semibold text-sa-primary">{t("account.dateOfBirth")}</p>
          <p className="mt-1 text-label text-sa-secondary">{t("account.dateOfBirthAsk")}</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className={`${tapArea} shrink-0 text-caption font-semibold text-terra hover:underline`}
        >
          {t("account.dateOfBirthAdd")}
        </button>
      </div>
    );
  }

  return (
    <form
      id={DATE_OF_BIRTH_ID}
      className="border-b border-sa-border py-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const problem = dateOfBirthProblem(value);
        if (problem) {
          setError(t(PROBLEM_TEXT[problem]));
          return;
        }
        setError(null);
        void updateMe
          .unwrap({ dateOfBirth: value })
          .then(() => setEditing(false))
          .catch(() => undefined);
      }}
    >
      <label htmlFor="account-date-of-birth" className="text-caption font-semibold text-sa-primary">
        {t("account.dateOfBirth")}
      </label>
      <p className="mt-1 text-caption text-sa-secondary">{t("account.dateOfBirthOnce")}</p>
      {/*
        Phones (owner, 2026-12-21): an empty date box there shows no format and no calendar, unlike a
        computer's, so touch screens get the format hint and a calendar icon of their own; the tap
        still opens the phone's date picker.
      */}
      <div className="relative mt-3 max-w-[280px]">
        <input
          id="account-date-of-birth"
          type="date"
          autoComplete="bday"
          className={`${accountInputClass} pointer-coarse:appearance-none pointer-coarse:pe-11 pointer-coarse:[&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-date-and-time-value]:text-start ${
            value ? "" : "pointer-coarse:text-transparent"
          }`}
          data-empty={value ? undefined : ""}
          value={value}
          max={latestDateOfBirth()}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "account-date-of-birth-error" : undefined}
          onChange={(event) => setValue(event.target.value)}
        />
        {value ? null : (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-3.5 hidden items-center text-body-sm text-sa-muted pointer-coarse:flex"
          >
            {t("account.dateOfBirthFormat")}
          </span>
        )}
        <CalendarDays
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute end-3.5 top-1/2 hidden -translate-y-1/2 text-sa-secondary pointer-coarse:block"
        />
      </div>
      {error ? (
        <p id="account-date-of-birth-error" className="mt-1 text-caption text-red-600">
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex gap-3">
        <button aria-busy={Boolean(updateMe.isPending) || undefined} type="submit" className={accountBtnPrimary} disabled={updateMe.isPending}>
          <BusyLabel busy={Boolean(updateMe.isPending)} status={t("account.saving")}>{t("account.save")}</BusyLabel>
        </button>
        <button
          type="button"
          className={accountBtnGhost}
          onClick={() => {
            setEditing(false);
            setError(null);
          }}
          disabled={updateMe.isPending}
        >
          {t("account.cancel")}
        </button>
      </div>
    </form>
  );
}
