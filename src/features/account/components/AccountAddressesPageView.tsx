"use client";

import { countryUsesPostalCode } from "@/lib/address/postalCodes";
import { Fragment, useEffect, useState, type FormEvent } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PageLoading } from "@/components/ui/PageLoading";
import { PhoneNumberField } from "@/components/ui/PhoneNumberField";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { formErrorText } from "@/lib/i18n/formErrors";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { Combobox } from "@/components/ui/select/Combobox";
import { Select } from "@/components/ui/select/Select";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import {
  accountBtnGhost,
  accountBtnPrimary,
  accountInputClass,
  accountSelectTrigger,
} from "../constants/accountForm";
import { accountContainer } from "../constants/accountLayout";
import { useCustomerAddresses } from "../hooks/useCustomerAddresses";
import { customerAccountKeys } from "../api/customerAccount.keys";
import { listCustomerPhones } from "../api/customerAccount.service";
import { useApiQuery } from "@/lib/api/queryHooks";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  addressBookSchema,
  addressFormToDto,
  type AddressBookFormValues,
} from "../schemas/addressBook.schema";
import { GooglePlacesProvider } from "@/lib/google/GooglePlacesProvider";
import { PlacesAddressInput } from "@/lib/google/PlacesAddressInput";
import type { ParsedStreetAddress } from "@/lib/google/parseGooglePlace";
import {
  addressLinesFromParts,
  isJoinedPart,
  matchCountryRegion,
  normalizeCountryCode,
  partsFromAddress,
  placesOfRegion,
  regionChoices,
  regionSetFor,
  type AddressPartKey,
  type CountryRegionSet,
} from "../utils/addressRegions";
import { addressPartCode, latinDigits, postalCodeFormat, type AddressCode } from "../utils/addressFormats";
import { AddressPartInput } from "./AddressPartInput";
import { TownInput } from "./TownInput";
import { useRegionSet } from "../hooks/useRegionSet";
import type {
  CreateCustomerAddressDto,
  StorefrontCustomerAddressView,
} from "../types/customerAccount";
import { countryLabel, regionLabel, regionSetLabels } from "../utils/addressDisplay";
import { useAddressCountries } from "../hooks/useAddressCountries";
import { AccountPageShell } from "./AccountPageShell";
import { AccountPageTitle } from "./AccountPageTitle";
import { formatPhoneNumber } from "@/components/ui/phone/usePhoneNumberField";
import { tapArea } from "@/styles/tapArea";
import { BusyLabel } from "@/components/ui/BusyContent";

function Field({
  label,
  error,
  problem,
  children,
  group = false,
}: {
  label: string;
  /** A `formError.*` key. */
  error?: string;
  /** What is wrong, already in the page's language (the address-format fields). */
  problem?: string;
  children: React.ReactNode;
  /** A field made of several controls (phone: country + number) names them itself, not by a wrapping label. */
  group?: boolean;
}) {
  const t = useShopCopy();
  const Wrapper = group ? "div" : "label";
  return (
    <Wrapper className="block">
      <span className="mb-1.5 block text-caption font-semibold uppercase tracking-[0.08em] text-sa-muted">
        {label}
      </span>
      {children}
      {error || problem ? (
        <span className="mt-1 block text-caption text-red-600">{problem ?? formErrorText(t, error)}</span>
      ) : null}
    </Wrapper>
  );
}

const toDto = addressFormToDto;

type AddressPartValues = Partial<Record<AddressPartKey, string>>;

/**
 * How the form starts for a country: the values of its own address format (UAE-G827), empty for a
 * new address; null for the two classic lines (no format, or a saved address that does not read back
 * into it, which stays editable as it is).
 */
function startingParts(
  set: CountryRegionSet | null,
  address: { address1?: string; address2?: string; city?: string },
): AddressPartValues | null {
  if (!set?.format) return null;
  return address.address1?.trim() ? partsFromAddress(set.format, address) : {};
}

function AddressForm({
  initial,
  isFirst,
  accountPhone,
  submitting,
  onCancel,
  onSubmit,
}: {
  initial?: StorefrontCustomerAddressView;
  isFirst: boolean;
  /** A new address starts with the account's main phone (the customer can change or clear it). */
  accountPhone?: string | null;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: (dto: CreateCustomerAddressDto) => Promise<void>;
}) {
  const addressCountries = useAddressCountries(initial?.countryCode);
  const defaults: AddressBookFormValues = {
    firstName: initial?.firstName ?? "",
    lastName: initial?.lastName ?? "",
    address1: initial?.address1 ?? "",
    address2: initial?.address2 ?? "",
    city: initial?.city ?? "",
    province: initial?.province ?? "",
    postalCode: initial?.postalCode ?? "",
    // A new address starts on the selected market's country (none while unknown: the field asks).
    countryCode: initial?.countryCode || addressCountries.marketCountry,
    phone: initial ? (initial.phoneE164 ?? "") : (accountPhone ?? ""),
    // A first address becomes the default so checkout can prefill it.
    isDefaultShipping: initial?.isDefaultShipping ?? isFirst,
    isDefaultBilling: initial?.isDefaultBilling ?? isFirst,
  };

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getFieldState,
    formState: { errors },
  } = useForm<AddressBookFormValues>({
    resolver: zodResolver(addressBookSchema),
    defaultValues: defaults,
  });
  const t = useShopCopy();
  const [countryCode, setCountryCode] = useState(defaults.countryCode);
  // The country's regions from the backend (admin Settings → Address regions).
  const regionSet = useRegionSet(countryCode);
  const regionText = regionSet ? regionSetLabels(regionSet, t) : null;
  const values = useWatch({ control });
  const address1 = values.address1 ?? "";
  // The fields of the country's own address format, decided when its regions arrive, never while typing.
  const [format, setFormat] = useState(() => ({ set: regionSet, parts: startingParts(regionSet, defaults) }));
  if (format.set !== regionSet) setFormat({ set: regionSet, parts: startingParts(regionSet, values) });
  const parts = format.parts;
  const formatFields = parts ? regionSet?.format : null;
  const places = placesOfRegion(regionSet, values.province);
  const setPart = (key: AddressPartKey, value: string) => {
    const next = { ...parts, [key]: value };
    setFormat({ set: regionSet, parts: next });
    const lines = addressLinesFromParts(next);
    setValue("address1", lines.address1, { shouldDirty: true });
    setValue("address2", lines.address2, { shouldDirty: true });
    if (key === "area") setValue("city", lines.city, { shouldDirty: true });
  };
  // A country with its own form (and the US, with its states and ZIP codes) needs what its couriers
  // need; elsewhere the region and postcode stay optional here.
  const isUs = countryCode === "US";
  const postalRequired = formatFields
    ? formatFields.some((field) => field.key === "postalCode" && field.required)
    : isUs;
  const showPostal = formatFields
    ? formatFields.some((field) => field.key === "postalCode")
    : countryUsesPostalCode(countryCode);
  const postalLabel = isUs ? t("checkout.form.zip") : t("checkout.form.postal");
  const partLabel = (key: AddressPartKey) => t(`address.part.${key}` as Parameters<typeof t>[0]);
  const [checked, setChecked] = useState(false);
  /** What is missing or has the wrong shape in those fields, in the page's language. */
  const ownProblems = (): Partial<Record<AddressPartKey | "province", string>> => {
    const found: Partial<Record<AddressPartKey | "province", string>> = {};
    const check = (
      key: AddressPartKey | "province",
      field: string,
      value: string | undefined,
      required: boolean,
      code: AddressCode | null,
    ) => {
      const given = value?.trim() ?? "";
      if (!given) {
        if (required) found[key] = t("formError.requiredNamed", { field });
      } else if (code && !new RegExp(`^(?:${code.pattern})$`).test(given)) {
        found[key] = t("formError.invalidExample", { field, example: code.example });
      }
    };
    if (regionText) check("province", regionText.label, values.province, Boolean(formatFields) || isUs, null);
    for (const field of formatFields ?? []) {
      if (!isJoinedPart(field.key)) continue;
      check(field.key, partLabel(field.key), parts?.[field.key], field.required, addressPartCode(countryCode, field.key));
    }
    if (showPostal) check("postalCode", postalLabel, values.postalCode, postalRequired, postalCodeFormat(countryCode));
    return found;
  };
  const problems = checked ? ownProblems() : {};
  // The account's phone may load after the form opened: fill it in only while the field is
  // still empty and untouched, never over what the customer typed.
  const phoneValue = useWatch({ control, name: "phone" });
  useEffect(() => {
    if (initial || !accountPhone || phoneValue) return;
    if (getFieldState("phone").isDirty) return;
    setValue("phone", accountPhone);
  }, [initial, accountPhone, phoneValue, getFieldState, setValue]);

  const address1Field = (
    <div className="sm:col-span-2">
      <Field label={t("address.address")} error={errors.address1?.message}>
        <PlacesAddressInput
          className={accountInputClass}
          placeholder={t("address.streetPlaceholder")}
          value={address1}
          countryCode={countryCode}
          onChange={(value) =>
            setValue("address1", value, { shouldValidate: true, shouldDirty: true })
          }
          onResolved={(parsed: ParsedStreetAddress) => {
            if (parsed.address1) {
              setValue("address1", parsed.address1, {
                shouldValidate: true,
                shouldDirty: true,
              });
            }
            if (parsed.address2) {
              setValue("address2", parsed.address2, { shouldDirty: true });
            }
            if (parsed.postalCode) {
              setValue("postalCode", parsed.postalCode, { shouldDirty: true });
            }
            if (parsed.city) {
              setValue("city", parsed.city, {
                shouldValidate: true,
                shouldDirty: true,
              });
            }
            const googleCountry = normalizeCountryCode(parsed.countryCode);
            const nextCountry = addressCountries.options.some(
              (item) => item.code === googleCountry,
            )
              ? googleCountry
              : countryCode;
            if (nextCountry !== countryCode) {
              setCountryCode(nextCountry);
              setValue("countryCode", nextCountry, { shouldDirty: true });
            }
            // Only the loaded country's list can match; another country's region stays as typed.
            const region = matchCountryRegion(
              regionSetFor(regionSet, nextCountry),
              parsed.province,
              parsed.city,
            );
            if (region) {
              setValue("province", region, { shouldDirty: true });
            }
          }}
        />
      </Field>
    </div>
  );
  const address2Field = (
    <div className="sm:col-span-2">
      <Field label={t("address.address2")}>
        <input className={accountInputClass} autoComplete="address-line2" {...register("address2")} />
      </Field>
    </div>
  );
  const cityField = (
    <Field label={t("address.city")} error={errors.city?.message}>
      <TownInput
        regionSet={regionSet}
        region={values.province}
        countryCode={countryCode}
        className={accountInputClass}
        autoComplete="address-level2"
        aria-invalid={errors.city ? true : undefined}
        {...register("city")}
        value={values.city ?? ""}
        onTown={(town) => {
          setValue("city", town.city, { shouldValidate: true, shouldDirty: true });
          if (town.region !== undefined) setValue("province", town.region, { shouldDirty: true });
        }}
      />
    </Field>
  );
  const postalField = showPostal ? (
    <Field
      label={postalRequired ? postalLabel : t("checkout.form.postalOptional")}
      problem={problems.postalCode}
    >
      <input
        className={accountInputClass}
        autoComplete="postal-code"
        placeholder={postalCodeFormat(countryCode)?.example}
        inputMode={postalCodeFormat(countryCode)?.numeric ? "numeric" : undefined}
        aria-invalid={problems.postalCode ? true : undefined}
        {...register("postalCode", { setValueAs: (value: string) => latinDigits(value ?? "") })}
      />
    </Field>
  ) : null;

  return (
    <GooglePlacesProvider>
    <form
      className="rounded-lg border border-terra/40 bg-surface p-5 shadow-[0_10px_30px_-20px_rgba(140,68,53,0.5)] sm:p-6 md:col-span-2"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = event.currentTarget;
        setChecked(true);
        const complete = Object.keys(ownProblems()).length === 0;
        void handleSubmit(async (given) => {
          if (complete) await onSubmit(toDto(given));
        })(event);
        // To the first of the country's own fields to fix, once its message is on the page.
        if (!complete) requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      }}
      noValidate
    >
      <p className="mb-5 text-body font-semibold text-sa-primary">
        {initial ? t("address.edit") : t("address.addNew")}
      </p>

      <div className="grid gap-4 sm:grid-cols-2" data-address-fields>
        <Field label={t("account.firstName")} error={errors.firstName?.message}>
          <input className={accountInputClass} autoComplete="given-name" {...register("firstName")} />
        </Field>
        <Field label={t("account.lastName")} error={errors.lastName?.message}>
          <input className={accountInputClass} autoComplete="family-name" {...register("lastName")} />
        </Field>
        <Field label={t("address.country")} error={errors.countryCode?.message} group>
          <Controller
            control={control}
            name="countryCode"
            render={({ field }) => (
              <Combobox
                label={t("address.country")}
                labelHidden
                name={field.name}
                autoComplete="country"
                value={field.value ?? ""}
                invalid={Boolean(errors.countryCode)}
                options={addressCountries.options.map((c) => ({
                  value: c.code,
                  label: c.name,
                  keywords: [c.code],
                }))}
                onChange={(next) => {
                  field.onChange(next);
                  // A region belongs to its country: a new country starts with none chosen.
                  if (next !== countryCode) {
                    setValue("province", "");
                    // Nor do another country's block or district fit: its own fields start empty.
                    if (parts) for (const name of ["address1", "address2", "city", "postalCode"] as const) setValue(name, "");
                  }
                  setCountryCode(next);
                }}
                triggerClassName={accountSelectTrigger}
              />
            )}
          />
        </Field>
        <Field label={regionText?.label ?? t("address.kind.region")} problem={problems.province} group={Boolean(regionSet)}>
          {regionSet ? (
            <Controller
              control={control}
              name="province"
              render={({ field }) => (
                <Select
                  label={regionText?.label ?? t("address.kind.region")}
                  labelHidden
                  name={field.name}
                  autoComplete="address-level1"
                  placeholder={regionText?.placeholder}
                  value={field.value ?? ""}
                  invalid={Boolean(problems.province)}
                  options={regionChoices(regionSet, field.value).map((region) => ({
                    value: region,
                    label: regionLabel(countryCode, region, t),
                  }))}
                  onChange={field.onChange}
                  triggerClassName={accountSelectTrigger}
                />
              )}
            />
          ) : (
            <input className={accountInputClass} autoComplete="address-level1" {...register("province")} />
          )}
        </Field>
        {formatFields ? (
          <>
            {formatFields.map((field) => (
              <Fragment key={field.key}>
                {field.key === "address1" ? (
                  address1Field
                ) : field.key === "address2" ? (
                  address2Field
                ) : field.key === "city" ? (
                  cityField
                ) : field.key === "postalCode" ? (
                  postalField
                ) : (
                  <Field
                    label={field.required ? partLabel(field.key) : `${partLabel(field.key)} ${t("checkout.form.optional")}`}
                    problem={problems[field.key]}
                  >
                    <AddressPartInput
                      partKey={field.key}
                      countryCode={countryCode}
                      places={places}
                      name={`part-${field.key}`}
                      className={accountInputClass}
                      autoComplete={field.key === "area" ? "address-level2" : "off"}
                      aria-invalid={problems[field.key] ? true : undefined}
                      value={parts?.[field.key] ?? ""}
                      onChange={(value) => setPart(field.key, value)}
                    />
                  </Field>
                )}
              </Fragment>
            ))}
            {/* The address book always keeps a city. */}
            {formatFields.some((field) => field.key === "city" || field.key === "area") ? null : cityField}
          </>
        ) : (
          <>
            {address1Field}
            {address2Field}
            {cityField}
            {postalField}
          </>
        )}
        <Field label={t("address.phoneOptional")} error={errors.phone?.message} group>
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <PhoneNumberField
                renderLabel={false}
                label={t("address.phoneOptional")}
                id="address-phone"
                value={field.value ?? ""}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
        </Field>
      </div>

      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
        <label className="flex cursor-pointer items-center gap-2 text-label text-sa-primary">
          <input type="checkbox" className="size-4 accent-terra" {...register("isDefaultShipping")} />
          {t("address.defaultShippingAddress")}
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-label text-sa-primary">
          <input type="checkbox" className="size-4 accent-terra" {...register("isDefaultBilling")} />
          {t("address.defaultBillingAddress")}
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button aria-busy={Boolean(submitting) || undefined} type="submit" className={accountBtnPrimary} disabled={submitting}>
          <BusyLabel busy={Boolean(submitting)} status={t("account.saving")}>{t("address.save")}</BusyLabel>
        </button>
        <button type="button" className={accountBtnGhost} onClick={onCancel} disabled={submitting}>
          {t("account.cancel")}
        </button>
      </div>
    </form>
    </GooglePlacesProvider>
  );
}

function AddressCard({
  address,
  busy,
  onEdit,
  onDelete,
  onDefault,
}: {
  address: StorefrontCustomerAddressView;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onDefault: () => void;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const [confirming, setConfirming] = useState(false);
  const name =
    address.fullName?.trim() ||
    [address.firstName, address.lastName].filter(Boolean).join(" ").trim() ||
    t("address.address");
  const line = [address.address1, address.address2].filter(Boolean).join(", ");
  const province = address.province && address.countryCode ? regionLabel(address.countryCode, address.province, t) : address.province;
  const place = [address.city, province, address.postalCode].filter(Boolean).join(", ");
  const country = countryLabel(address.countryCode, locale, address.country);
  const isDefault = address.isDefaultShipping || address.isDefaultBilling;
  // Which address a button acts on (UAE-G903: every card had the same Edit / Remove).
  const which = line || name;

  return (
    <article
      className={`flex flex-col rounded-lg border bg-surface p-5 sm:p-6 ${
        isDefault ? "border-terra/50" : "border-sa-border"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="me-auto text-body font-semibold text-sa-primary">{name}</p>
        {address.isDefaultShipping ? (
          <span className="rounded-full bg-terra/10 px-2.5 py-0.5 text-caption font-semibold uppercase tracking-wide text-terra">
            {t("address.defaultShipping")}
          </span>
        ) : null}
        {address.isDefaultBilling ? (
          <span className="rounded-full bg-section-soft px-2.5 py-0.5 text-caption font-semibold uppercase tracking-wide text-sa-secondary">
            {t("address.defaultBilling")}
          </span>
        ) : null}
      </div>

      <address className="mt-3 flex flex-1 flex-col gap-0.5 text-label not-italic leading-relaxed text-sa-secondary">
        <span>{line}</span>
        {place ? <span>{place}</span> : null}
        {country ? <span>{country}</span> : null}
        {address.phoneE164 ? <span className="mt-1 text-sa-primary" dir="ltr">{formatPhoneNumber(address.phoneE164)}</span> : null}
      </address>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-sa-border pt-4 text-caption font-semibold">
        {confirming ? (
          <>
            <span className="font-normal text-sa-secondary">{t("address.removeConfirm")}</span>
            <button
              type="button"
              className={`${tapArea} text-[#b4483f] hover:underline disabled:opacity-50`}
              disabled={busy}
              onClick={onDelete}
            >
              {t("address.yesRemove")}
            </button>
            <button
              type="button"
              className="text-sa-secondary hover:text-sa-primary"
              onClick={() => setConfirming(false)}
            >
              {t("address.keep")}
            </button>
          </>
        ) : (
          <>
            <button type="button" className={`${tapArea} text-terra hover:underline disabled:opacity-50`} disabled={busy} onClick={onEdit} aria-label={t("account.editNamed", { name: which })}>
              {t("account.edit")}
            </button>
            {!address.isDefaultShipping || !address.isDefaultBilling ? (
              <button
                type="button"
                className={`${tapArea} text-terra hover:underline disabled:opacity-50`}
                disabled={busy}
                onClick={onDefault}
                aria-label={t("address.setDefaultNamed", { name: which })}
              >
                {t("address.setDefault")}
              </button>
            ) : null}
            <button
              type="button"
              className={`${tapArea} ms-auto text-sa-secondary hover:text-[#b4483f] disabled:opacity-50`}
              disabled={busy}
              onClick={() => setConfirming(true)}
              aria-label={t("account.removeNamed", { name: which })}
            >
              {t("account.remove")}
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export function AccountAddressesPageView() {
  const t = useShopCopy();
  const { list, create, update, remove, setDefault } = useCustomerAddresses();
  // The account's main phone (else the signed-in profile's), offered on a new address.
  const phones = useApiQuery(customerAccountKeys.phones(), listCustomerPhones);
  const profilePhone = useAuthStore((state) => state.user?.phoneE164 ?? null);
  const accountPhone = phones.data?.find((phone) => phone.isPrimary)?.phoneE164 ?? profilePhone;
  const [mode, setMode] = useState<"idle" | "create" | string>("idle");

  const addresses = list.data ?? [];
  const busy = create.isPending || update.isPending || remove.isPending || setDefault.isPending;

  return (
    <AccountPageShell>
      <AccountPageTitle
        title={t("pages.title.addresses")}
        subtitle={t("address.subtitle")}
      />
      <div className={`${accountContainer} pb-20`}>
        {list.isPending ? (
          <PageLoading shape="list" label={t("address.loading")} />
        ) : list.isError ? (
          <div className="rounded-lg border border-sa-border bg-section-soft px-6 py-10 text-center">
            <p className="text-body-sm text-sa-primary">{t("address.loadFailed")}</p>
            <p className="mt-1 text-caption text-sa-secondary">{getUserFacingErrorMessage(list.error)}</p>
            <button
              type="button"
              onClick={() => void list.refetch()}
              className={`${tapArea} mt-4 text-caption font-semibold text-terra hover:underline`}
            >
              {t("tryAgain")}
            </button>
          </div>
        ) : (
          <>
            {addresses.length === 0 && mode === "idle" ? (
              <div className="flex flex-col items-center rounded-lg border border-dashed border-sa-border bg-surface px-6 py-14 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-section-soft text-terra" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0112 2.5a7 7 0 017 7C19 14.8 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </svg>
                </span>
                <p className="mt-4 text-body font-semibold text-sa-primary">{t("address.empty")}</p>
                <p className="mt-1 max-w-sm text-label text-sa-secondary">
                  {t("address.emptyText")}
                </p>
                <button type="button" className={`${accountBtnPrimary} mt-6`} onClick={() => setMode("create")}>
                  {t("address.addAn")}
                </button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {addresses.map((address) =>
                  mode === address.id ? (
                    <AddressForm
                      key={address.id}
                      initial={address}
                      isFirst={false}
                      submitting={update.isPending}
                      onCancel={() => setMode("idle")}
                      onSubmit={async (dto) => {
                        await update.unwrap({ addressId: address.id, dto });
                        setMode("idle");
                      }}
                    />
                  ) : (
                    <AddressCard
                      key={address.id}
                      address={address}
                      busy={busy}
                      onEdit={() => setMode(address.id)}
                      onDelete={() => void remove.unwrap(address.id)}
                      onDefault={() => void setDefault.unwrap({ addressId: address.id, target: "both" })}
                    />
                  ),
                )}

                {mode === "create" ? (
                  <AddressForm
                    isFirst={addresses.length === 0}
                    accountPhone={accountPhone}
                    submitting={create.isPending}
                    onCancel={() => setMode("idle")}
                    onSubmit={async (dto) => {
                      await create.unwrap(dto);
                      setMode("idle");
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setMode("create")}
                    disabled={mode !== "idle"}
                    className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-sa-border bg-transparent text-label font-semibold text-terra transition-colors hover:border-terra hover:bg-surface disabled:opacity-40"
                  >
                    <span className="text-title-lg leading-none" aria-hidden="true">+</span>
                    {t("address.addNew")}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AccountPageShell>
  );
}
