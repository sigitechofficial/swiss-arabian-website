"use client";

import { AccountPageTitle } from "./AccountPageTitle";
import { ChevronRight } from "lucide-react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/components/ui/Toaster";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { formErrorText } from "@/lib/i18n/formErrors";
import type { Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import {
  accountBtnGhost,
  accountBtnPrimary,
  accountInputClass,
  accountLinkBtn,
} from "../constants/accountForm";
import { accountContainer } from "../constants/accountLayout";
import { useUpdateCustomerMe } from "../hooks/useUpdateCustomerMe";
import {
  profileNameSchema,
  type ProfileNameFormValues,
} from "../schemas/phoneBook.schema";
import { AccountConsentsSection } from "./AccountConsentsSection";
import { AccountDateOfBirthRow } from "./AccountDateOfBirthRow";
import { AccountDeleteSection } from "./AccountDeleteSection";
import { AccountStockAlertsSection } from "./AccountStockAlertsSection";
import { AccountPageShell } from "./AccountPageShell";
import { AccountPhonesSection } from "./AccountPhonesSection";
import { AccountPrefBlock, PROFILE_MEASURE } from "./AccountPrefBlock";
import { AccountSearchAlertsSection } from "./AccountSearchAlertsSection";
import { tapArea } from "@/styles/tapArea";
import { accountBlock, accountBlockRows, accountSectionTitle } from "@/styles/accountChrome";
import { brandLinkEnabled } from "@/lib/brand/features";
import { BusyLabel } from "@/components/ui/BusyContent";

function DetailRow({
  label,
  value,
  onEdit,
  editHref,
}: {
  label: string;
  value: string;
  onEdit?: () => void;
  editHref?: string;
}) {
  const t = useShopCopy();
  const editClass =
    `${tapArea} shrink-0 text-caption font-semibold text-terra hover:underline`;

  return (
    <div className="flex items-start justify-between gap-4 border-b border-sa-border py-5">
      <div className="min-w-0">
        <p className="text-caption font-semibold text-sa-primary">{label}</p>
        {/* Its own direction: an email or a Latin name on an Arabic page is cut at its end (UAE-G922). */}
        <p dir="auto" className="mt-1 truncate text-label text-sa-secondary [text-align:match-parent]">
          {value}
        </p>
      </div>
      {editHref ? (
        <LocaleLink href={editHref} className={editClass} aria-label={t("account.editNamed", { name: label })}>
          {t("account.edit")}
        </LocaleLink>
      ) : onEdit ? (
        <button type="button" onClick={onEdit} className={editClass} aria-label={t("account.editNamed", { name: label })}>
          {t("account.edit")}
        </button>
      ) : null}
    </div>
  );
}

function soon(t: Translator, label: string) {
  toast(t("account.soon", { label }), "info");
}

function NameEditor({
  onDone,
}: {
  onDone: () => void;
}) {
  const t = useShopCopy();
  const user = useCurrentUser();
  const updateMe = useUpdateCustomerMe();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileNameFormValues>({
    resolver: zodResolver(profileNameSchema),
    defaultValues: {
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
    },
  });

  return (
    <form
      className="border-b border-sa-border py-5"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        await updateMe.unwrap({
          firstName: values.firstName.trim(),
          lastName: values.lastName?.trim() || undefined,
        });
        onDone();
      })}
    >
      <p className="text-caption font-semibold text-sa-primary">{t("account.name")}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <input
            className={accountInputClass}
            placeholder={t("account.firstName")}
            {...register("firstName")}
          />
          {errors.firstName ? (
            <p className="mt-1 text-caption text-red-600">
              {formErrorText(t, errors.firstName.message)}
            </p>
          ) : null}
        </div>
        <input
          className={accountInputClass}
          placeholder={t("account.lastName")}
          {...register("lastName")}
        />
      </div>
      <div className="mt-3 flex gap-3">
        <button
          aria-busy={Boolean(updateMe.isPending) || undefined}
          type="submit"
          className={accountBtnPrimary}
          disabled={updateMe.isPending}
        >
          <BusyLabel busy={Boolean(updateMe.isPending)} status={t("account.saving")}>{t("account.save")}</BusyLabel>
        </button>
        <button
          type="button"
          className={accountBtnGhost}
          onClick={onDone}
          disabled={updateMe.isPending}
        >
          {t("account.cancel")}
        </button>
      </div>
    </form>
  );
}

function ProfileContent() {
  const t = useShopCopy();
  const user = useCurrentUser();
  const [editingName, setEditingName] = useState(false);
  const displayName =
    user?.fullName?.trim() ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    "—";
  const email = user?.email?.trim() || "—";

  return (
    <>
      <AccountPageTitle title={t("account.tab.profile")} />

      {/* Every section a white block in one column (owner, 2027-01-01), 20px apart. */}
      <div className={`${accountContainer} pb-[clamp(2rem,4vw,3rem)]`}>
        <div className={`${PROFILE_MEASURE} flex flex-col gap-5`}>
          <section className={accountBlock}>
            <h2 className={accountSectionTitle}>{t("account.details")}</h2>
            <div className={`mt-2 ${accountBlockRows}`}>
              {editingName ? (
                <NameEditor onDone={() => setEditingName(false)} />
              ) : (
                <DetailRow
                  label={t("account.name")}
                  value={displayName}
                  onEdit={() => setEditingName(true)}
                />
              )}
              <DetailRow label={t("account.email")} value={email} />
              <AccountDateOfBirthRow />
              <DetailRow
                label={t("account.password")}
                value="••••••••••••"
                editHref="/account/security"
              />
            </div>
          </section>

          <section className={accountBlock}>
            <AccountPhonesSection />
          </section>

          <section className={accountBlock}>
            <h2 className={accountSectionTitle}>{t("pages.title.reviews")}</h2>
            <p className="mt-1 text-label text-sa-secondary">{t("account.reviewsText")}</p>
            <LocaleLink href="/account/reviews" className={`${accountLinkBtn} mt-3`}>
              {t("account.manageReviews")}
              <ChevronRight size={16} className="rtl:rotate-180" aria-hidden="true" />
            </LocaleLink>
          </section>

          <section className={accountBlock}>
            <h2 className={accountSectionTitle}>{t("account.passkeys")}</h2>
            <p className="mt-1 text-label leading-normal text-sa-secondary">{t("account.passkeysText")}</p>
            <button
              type="button"
              onClick={() => soon(t, t("account.passkeys"))}
              className={`${tapArea} mt-3 text-label font-semibold text-terra hover:underline`}
            >
              {t("account.addPasskey")}
            </button>
          </section>

          {/* Checkout preferences: where orders go and how they are paid, in one block. */}
          <section className={accountBlock}>
            <h2 className={accountSectionTitle}>{t("account.checkoutPrefs")}</h2>
            <div className="mt-3 flex flex-col divide-y divide-sa-border">
              <div className="flex flex-wrap items-center justify-between gap-3 [&:not(:last-child)]:pb-4">
                <h3 className="m-0 text-body-sm font-medium text-sa-primary">{t("account.shippingAddresses")}</h3>
                <LocaleLink href="/account/addresses" className={accountLinkBtn}>
                  {t("account.manageAddresses")}
                  <ChevronRight size={16} className="rtl:rotate-180" aria-hidden="true" />
                </LocaleLink>
              </div>
              {brandLinkEnabled("/account/payments") ? (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <h3 className="m-0 text-body-sm font-medium text-sa-primary">{t("account.paymentMethods")}</h3>
                <LocaleLink href="/account/payments" className={accountLinkBtn}>
                  {t("account.viewPayments")}
                  <ChevronRight size={16} className="rtl:rotate-180" aria-hidden="true" />
                </LocaleLink>
              </div>
              ) : null}
            </div>
          </section>

          <AccountPrefBlock title={t("account.commsPrefs")}>
            <AccountConsentsSection />
          </AccountPrefBlock>

          <AccountPrefBlock title={t("stockAlertsTitle")}>
            <AccountStockAlertsSection />
          </AccountPrefBlock>

          <AccountSearchAlertsSection />

          <AccountDeleteSection />
        </div>
      </div>
    </>
  );
}

/** Profile — Figma 1230:9413 */
export function AccountProfilePageView() {
  return (
    <AccountPageShell>
      <ProfileContent />
    </AccountPageShell>
  );
}
