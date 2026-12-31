"use client";

import { countryUsesPostalCode } from "@/lib/address/postalCodes";
import { useMemo, useState, type ReactNode } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAfterSalesList, AFTER_SALES_KIND_FILTERS, AFTER_SALES_STATUS_FILTERS } from "@/features/afterSales/hooks/useAfterSalesList";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAccountDashboard, useChangePassword } from "@/features/account/hooks/useAccountPages";
import { useCustomerAddresses } from "@/features/account/hooks/useCustomerAddresses";
import { ACCOUNT_PHONES_ID, useCustomerPhones } from "@/features/account/hooks/useCustomerPhones";
import { usePhoneVerification } from "@/features/account/hooks/usePhoneVerification";
import { COMMUNICATION_PREFERENCES_ID, useCommunicationPreferences } from "@/features/account/hooks/useCommunicationPreferences";
import { useStoreCreditAccounts } from "@/features/storeCredit/hooks/useStoreCreditAccounts";
import { useSearchAlerts } from "@/features/account/hooks/useSearchAlerts";
import { useStockAlerts } from "@/features/account/hooks/useStockAlerts";
import { useUpdateCustomerMe } from "@/features/account/hooks/useUpdateCustomerMe";
import { DATE_OF_BIRTH_ID, useDateOfBirthOnFile } from "@/features/account/components/AccountDateOfBirthRow";
import {
  dateOfBirthProblem,
  formatDateOfBirth,
  latestDateOfBirth,
  type DateOfBirthProblem,
} from "@/features/account/utils/dateOfBirth";
import { intlLocale } from "@/lib/i18n/locales";
import { regionChoices } from "@/features/account/utils/addressRegions";
import { useRegionSet } from "@/features/account/hooks/useRegionSet";
import { useAddressCountries } from "@/features/account/hooks/useAddressCountries";
import { countryLabel, regionLabel } from "@/features/account/utils/addressDisplay";
import { useShopLocale, useShopTranslator } from "@/lib/i18n/ShopLocaleProvider";
import {
  addressBookSchema,
  addressFormToDto,
  type AddressBookFormValues,
} from "@/features/account/schemas/addressBook.schema";
import { profileNameSchema, type ProfileNameFormValues } from "@/features/account/schemas/phoneBook.schema";
import type { StorefrontCustomerAddressView } from "@/features/account/types/customerAccount";
import { orderNeedsPaying, paymentFilterOf, shopperPaymentStatus, usePaymentHistory, type PaymentFilter } from "@/features/payments/hooks/usePaymentHistory";
import { useMyReviewsFeed } from "@/features/reviews/hooks/useProductReviews";
import { useReviewMutations } from "@/features/reviews/hooks/useReviewMutations";
import { useAccountWishlist } from "@/features/wishlist/hooks/useAccountWishlist";
import { useWishlistMutations } from "@/features/wishlist/hooks/useWishlistMutations";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { Button, Checkbox, Chip, Field, FieldGrid, SelectField, Stars } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useReviewsCopy } from "@/features/catalog/i18n/reviewsCopy";
import { useSapilCopy, type SapilTranslator } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { SapilLink, SapilSkeleton, richText, useSapilDate, useSapilMoney } from "../../components/commerce/shared";
import { SapilPhoneField, isValidMobile } from "../../components/commerce/SapilPhoneField";
import {
  AccountPage,
  AccountPanel,
  Card,
  EmptyStatePanel,
  HelpLinksPanel,
  LoadError,
  SignOutButton,
  StatusPill,
  OrderStatusPills,
  statusText,
  type HelpLink,
} from "../../components/account/AccountChrome";
import {
  CircleHelp,
  CreditCard,
  Heart,
  MapPin,
  Star,
  MessageCircle,
  Package,
  RotateCcw,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { CodeField, PasswordField } from "../../components/account/AuthFields";
import { SapilAccountDeleteCard } from "../../components/account/SapilAccountDeleteCard";
import { SapilProductCard } from "../../components/product";
import { FormMessage } from "../../components/account/FormCard";
import { SapilExchangeCard, SapilReturnCard } from "../../components/afterSales/SapilAfterSalesCards";
import { formatPhoneNumber } from "@/components/ui/phone/usePhoneNumberField";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";
import { BusyLabel } from "@/components/ui/BusyContent";

const linkBtn = cx(buttonClass("link"), "!text-[14px]");

function Loading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-[14px]">
      <SapilSkeleton className="h-[120px] !rounded-[24px]" />
      <SapilSkeleton className="h-[120px] !rounded-[24px]" />
    </div>
  );
}

/* ——— dashboard ——— */

/** Saved address region / country in the page's language (stored values stay English). */
function useAddressPlaceNames() {
  const shopT = useShopTranslator();
  const locale = useShopLocale();
  return {
    region: (countryCode: string | null | undefined, region: string | null | undefined) =>
      region && countryCode ? regionLabel(countryCode, region, shopT) : region,
    country: (countryCode: string | null | undefined, saved: string | null | undefined) =>
      countryCode ? countryLabel(countryCode, locale, saved) : saved,
  };
}

/** Help links on the overview (Swiss Arabian's "Need help?" list, Sapil's pages). */
const HELP_LINKS: HelpLink[] = [
  { href: "/track", label: "account.dashTrack", icon: Truck },
  { href: "/account/returns", label: "account.dashReturns", icon: RotateCcw },
  { href: "/faq", label: "account.dashFaq", icon: CircleHelp },
  { href: "/pages/contact", label: "account.dashContact", icon: MessageCircle },
];

const outlineCta =
  "inline-flex h-[40px] shrink-0 items-center justify-center rounded-full border border-[rgba(30,27,24,.22)] px-[20px] text-[12.5px] font-[500] text-sapil-ink [transition:border-color_.2s] hover:border-sapil-ink";

/**
 * `/account`: laid out like Swiss Arabian's account dashboard. Main column: the latest order
 * and the section tiles; side column: the delivery address and help links.
 */
export function SapilAccountPage() {
  const t = useSapilCopy();
  const place = useAddressPlaceNames();
  const money = useSapilMoney();
  const date = useSapilDate();
  const { firstName, isNew, recentQuery, recentOrder, addresses, logout } = useAccountDashboard();
  const saved = Array.isArray(addresses.data) ? addresses.data : [];
  const primary = saved.find((a) => a.isDefaultShipping) ?? saved[0];
  const primaryName = primary ? primary.fullName || [primary.firstName, primary.lastName].filter(Boolean).join(" ") : "";
  const primaryLines = primary
    ? [
        [primary.address1, primary.address2].filter(Boolean).join(", "),
        [primary.city, place.region(primary.countryCode, primary.province)].filter(Boolean).join(", "),
        place.country(primary.countryCode, primary.country),
      ].filter(Boolean)
    : [];
  const orderHref = recentOrder ? `/account/orders/${encodeURIComponent(recentOrder.orderId)}` : "/account/orders";

  return (
    <AccountPage
      crumb={t("account.account")}
      title={firstName ? (isNew ? t("account.dashWelcome") : t("account.dashWelcomeBack")) : t("account.dashWelcomeNoName")}
      accent={firstName ? `${firstName}.` : undefined}
      actions={<SignOutButton onClick={() => void logout()}>{t("account.signOut")}</SignOutButton>}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,340px)] items-start gap-[8px] max-900:grid-cols-[minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-[8px]">
          <AccountPanel
            id="acc-recent"
            title={t("account.dashRecent")}
            link={recentOrder ? { href: "/account/orders", label: t("account.dashAllOrders") } : undefined}
          >
            {recentQuery.isPending ? (
              <div className="flex items-center gap-[20px] px-[24px] py-[20px] max-600:px-[20px]" aria-busy="true">
                <SapilSkeleton className="size-[56px] shrink-0 !rounded-[12px]" />
                <SapilSkeleton className="h-[40px] flex-1" />
              </div>
            ) : recentOrder ? (
              <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[16px] px-[24px] py-[20px] max-600:px-[20px]">
                <span className="grid size-[56px] shrink-0 place-items-center rounded-[12px] bg-sapil-accent-soft text-sapil-accent" aria-hidden="true">
                  <Package size={22} strokeWidth={1.6} />
                </span>
                <div className="min-w-0 flex-1 basis-[240px]">
                  <p className="text-[14.5px] font-[500] leading-[1.35]">
                    <span dir="ltr">{orderDisplayNumber(recentOrder) ?? recentOrder.orderId.slice(0, 8).toUpperCase()}</span>
                  </p>
                  <p className="mt-[4px] flex flex-wrap items-center gap-x-[8px] gap-y-[4px] text-[12px] text-sapil-ink-2">
                    <span>{date(recentOrder.createdAt)}</span>
                    <i aria-hidden="true" className="not-italic text-sapil-line-2">·</i>
                    <span>{t("account.ordersItems", { count: recentOrder.itemCount })}</span>
                    <i aria-hidden="true" className="not-italic text-sapil-line-2">·</i>
                    <span>{money(Number(recentOrder.total), recentOrder.currency)}</span>
                  </p>
                  <p className="mt-[10px]">
                    <OrderStatusPills state={recentOrder.customerState} />
                  </p>
                </div>
                <SapilLink href={orderHref} className={outlineCta}>
                  {t("account.dashViewOrder")}
                </SapilLink>
              </div>
            ) : recentQuery.isError ? (
              // A failed request is not an empty history: never tell the customer they have no orders.
              <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[16px] px-[24px] py-[20px] max-600:px-[20px]" role="alert">
                <span className="grid size-[56px] shrink-0 place-items-center rounded-[12px] bg-sapil-accent-soft text-sapil-accent" aria-hidden="true">
                  <Package size={22} strokeWidth={1.6} />
                </span>
                <p className="min-w-0 flex-1 basis-[240px] text-[14px] text-sapil-ink-2">{t("account.loadFailed")}</p>
                <SapilLink href="/account/orders" className={outlineCta}>
                  {t("account.dashAllOrders")}
                </SapilLink>
              </div>
            ) : (
              <div className="flex flex-col items-center px-[20px] py-[20px] text-center">
                <span className="grid size-[56px] place-items-center rounded-full bg-sapil-accent-soft text-sapil-accent" aria-hidden="true">
                  <ShoppingBag size={24} strokeWidth={1.6} />
                </span>
                <p className="mt-[14px] max-w-[34ch] text-[14px] text-sapil-ink-2">{t("account.dashRecentNone")}</p>
                <Button href="/products" LinkComponent={SapilLink} className="mt-[16px] !h-[44px] !px-[22px] !text-[14px]">
                  {t("account.dashShop")}
                </Button>
              </div>
            )}
          </AccountPanel>

          <SapilStoreCreditPanel />

          {/* No section tiles here: the tab row above is the account menu (owner 2026-12-30: repeated). */}
        </div>

        <aside className="flex min-w-0 flex-col gap-[8px]">
          <AccountPanel
            id="acc-address"
            title={t("account.dashAddress")}
            link={{ href: "/account/addresses", label: primary ? t("account.dashManage") : t("account.dashAdd") }}
          >
            <div className="px-[24px] py-[20px] max-600:px-[20px]">
              {primary ? (
                <>
                  {primaryName ? <p className="text-[14px] font-[500]">{primaryName}</p> : null}
                  <p className="mt-[6px] text-[13px] leading-[1.6] text-sapil-ink-2">
                    {primaryLines.map((line) => (
                      <span className="block" key={line}>
                        {line}
                      </span>
                    ))}
                  </p>
                </>
              ) : (
                <p className="text-[13px] leading-[1.6] text-sapil-ink-2">{t("account.dashAddressNone")}</p>
              )}
            </div>
          </AccountPanel>

          <HelpLinksPanel id="acc-help" links={HELP_LINKS} />
        </aside>
      </div>
    </AccountPage>
  );
}

/** The shopper's store credit (Swiss `StoreCreditPanel`); nothing for a shopper who never had any. */
function SapilStoreCreditPanel() {
  const shop = useShopTranslator();
  const accounts = useStoreCreditAccounts();
  if (accounts.length === 0) return null;
  return (
    <AccountPanel id="acc-store-credit" title={shop("storeCredit.title")}>
      {accounts.map((account) => (
        <div key={account.key} className="border-b border-sapil-line px-[24px] py-[20px] last:border-b-0 max-600:px-[20px]">
          <p className="text-[18px] font-[500] tabular-nums">
            <bdi>{account.balance}</bdi>
          </p>
          {account.scope ? <p className="mt-[4px] text-[13px] text-sapil-ink-2">{account.scope}</p> : null}
          {account.expiring.map((part) => (
            <p key={part.key} className="mt-[4px] text-[13px] text-sapil-ink-2">
              {part.text}
            </p>
          ))}
          {account.movements.length ? (
            <ul className="mt-[14px] list-none" aria-label={shop("storeCredit.history")}>
              {account.movements.map((row) => (
                <li key={row.key} className="flex items-start justify-between gap-[16px] border-t border-sapil-line py-[10px] text-[13px]">
                  <span className="min-w-0">
                    <span className="block">{row.text}</span>
                    <span className="block text-[12px] text-sapil-ink-2">{row.date}</span>
                  </span>
                  <span dir="ltr" className="shrink-0 font-[500] tabular-nums">
                    {row.amount}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}
    </AccountPanel>
  );
}

/* ——— profile ——— */

function NameForm({ onDone }: { onDone: () => void }) {
  const t = useSapilCopy();
  const user = useCurrentUser();
  const updateMe = useUpdateCustomerMe();
  const form = useForm<ProfileNameFormValues>({
    resolver: zodResolver(profileNameSchema),
    defaultValues: { firstName: user?.firstName ?? "", lastName: user?.lastName ?? "" },
  });
  return (
    <form
      noValidate
      className="mt-[12px]"
      onSubmit={form.handleSubmit(async (values) => {
        await updateMe.unwrap({ firstName: values.firstName.trim(), lastName: values.lastName?.trim() || undefined });
        onDone();
      })}
    >
      <FieldGrid>
        <Field
          id="pf-first"
          autoComplete="given-name"
          label={t("account.profileFirstName")}
          {...form.register("firstName")}
          error={form.formState.errors.firstName ? t("account.authErrFullName") : undefined}
        />
        <Field id="pf-last" autoComplete="family-name" label={t("account.profileLastName")} {...form.register("lastName")} />
      </FieldGrid>
      <div className="flex gap-[12px] items-center mt-[14px]">
        <Button aria-busy={Boolean(updateMe.isPending) || undefined} type="submit" disabled={updateMe.isPending}>
          <BusyLabel busy={Boolean(updateMe.isPending)} status={t("account.saving")}>{t("account.save")}</BusyLabel>
        </Button>
        <button type="button" className={linkBtn} onClick={onDone}>
          {t("account.cancel")}
        </button>
      </div>
    </form>
  );
}

const DATE_OF_BIRTH_PROBLEM: Record<DateOfBirthProblem, SapilCopyKey> = {
  REQUIRED: "account.profileDateOfBirthErrRequired",
  NOT_A_DATE: "account.profileDateOfBirthErrNotADate",
  IN_FUTURE: "account.profileDateOfBirthErrInFuture",
  TOO_YOUNG: "account.profileDateOfBirthErrTooYoung",
  TOO_OLD: "account.profileDateOfBirthErrTooOld",
};

/**
 * The date of birth (UAE-G658/G659): asked for when missing (it gives the birthday bonus where
 * the market has one); once on file it is shown, and customer care corrects it.
 */
function SapilDateOfBirthCard({ row = false }: { row?: boolean }) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const onFile = useDateOfBirthOnFile();
  const updateMe = useUpdateCustomerMe();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (onFile === undefined) return null;
  if (row && !editing) {
    return (
      <div id={DATE_OF_BIRTH_ID}>
        <ProfileRow
          label={t("account.profileDateOfBirth")}
          action={onFile ? undefined : (
            <button type="button" className={linkBtn} onClick={() => setEditing(true)}>
              {t("account.profileDateOfBirthAdd")}
            </button>
          )}
        >
          {onFile ? (
            <>
              {formatDateOfBirth(onFile, intlLocale(locale))}
              <span className="block text-[12.5px] text-sapil-ink-2">{t("account.profileDateOfBirthLocked")}</span>
            </>
          ) : (
            <span className="text-sapil-ink-2">{t("account.profileDateOfBirthAsk")}</span>
          )}
        </ProfileRow>
      </div>
    );
  }
  const inner = (
    <>
      {onFile ? (
        <>
          <p className="text-[15px]">{formatDateOfBirth(onFile, intlLocale(locale))}</p>
          <p className="mt-[6px] text-[14px] text-sapil-ink-2">{t("account.profileDateOfBirthLocked")}</p>
        </>
      ) : !editing ? (
        <div className="flex justify-between items-center gap-[12px]">
          <p className="text-[14px] text-sapil-ink-2">{t("account.profileDateOfBirthAsk")}</p>
          <button type="button" className={linkBtn} onClick={() => setEditing(true)}>
            {t("account.profileDateOfBirthAdd")}
          </button>
        </div>
      ) : (
        <form
          noValidate
          className="mt-[12px]"
          onSubmit={(event) => {
            event.preventDefault();
            const problem = dateOfBirthProblem(value);
            if (problem) return setError(t(DATE_OF_BIRTH_PROBLEM[problem]));
            setError(null);
            void updateMe
              .unwrap({ dateOfBirth: value })
              .then(() => setEditing(false))
              .catch(() => undefined);
          }}
        >
          <Field
            id="pf-dob"
            type="date"
            autoComplete="bday"
            label={t("account.profileDateOfBirth")}
            help={t("account.profileDateOfBirthOnce")}
            max={latestDateOfBirth()}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            error={error ?? undefined}
          />
          <div className="flex gap-[12px] items-center mt-[14px]">
            <Button aria-busy={Boolean(updateMe.isPending) || undefined} type="submit" disabled={updateMe.isPending}>
              <BusyLabel busy={Boolean(updateMe.isPending)} status={t("account.saving")}>{t("account.save")}</BusyLabel>
            </Button>
            <button
              type="button"
              className={linkBtn}
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
            >
              {t("account.cancel")}
            </button>
          </div>
        </form>
      )}
    </>
  );
  return row ? (
    <div id={DATE_OF_BIRTH_ID} className="border-t border-sapil-line py-[12px]">
      {inner}
    </div>
  ) : (
    <Card title={t("account.profileDateOfBirth")} headingLevel="h3" id={DATE_OF_BIRTH_ID}>
      {inner}
    </Card>
  );
}

export function SapilAccountProfilePage() {
  const t = useSapilCopy();
  const user = useCurrentUser();
  const [editingName, setEditingName] = useState(false);
  const phones = useCustomerPhones();
  const shop = useShopTranslator();
  const prefs = useCommunicationPreferences();
  const verification = usePhoneVerification(() => void phones.refresh());
  // Asked for only where a choice below needs a confirmed number (WhatsApp marketing, ST-53).
  const asksToVerify = prefs.channels.some((one) => one.needsPhone);
  const [newPhone, setNewPhone] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.fullName || "";

  return (
    <AccountPage crumb={t("account.profileTitle")} title={t("account.profileTitle")} lede={t("account.profileLede")}>
      {/* Grouped cards, each with a heading; inside, label | value | action rows (owner 2026-12-30). */}
      <div className="flex flex-col gap-[8px] max-w-[860px]">
        <Card title={t("account.profileDetails")} headingLevel="h2" className={PROFILE_CARD}>
          <ProfileRow label={t("account.profileName")} action={!editingName ? (
            <button type="button" className={linkBtn} onClick={() => setEditingName(true)}>
              {t("account.edit")}
            </button>
          ) : undefined}>
            {editingName ? <NameForm onDone={() => setEditingName(false)} /> : name}
          </ProfileRow>
          <ProfileRow label={t("account.profileEmail")}>
            <span dir="ltr">{user?.email}</span>
          </ProfileRow>
          <SapilDateOfBirthCard row />
        </Card>
        <Card title={t("account.profilePhones")} headingLevel="h2" id={ACCOUNT_PHONES_ID} className={PROFILE_CARD}>
          {phones.list.isPending ? (
            <SapilSkeleton className="h-[44px]" />
          ) : phones.list.isError ? (
            <LoadError onRetry={() => void phones.list.refetch()} />
          ) : (
            <ul className="list-none">
              {(phones.list.data ?? []).length === 0 ? <li className="text-sapil-ink-2">{t("account.profilePhoneNone")}</li> : null}
              {(phones.list.data ?? []).map((phone) => (
                <li key={phone.id} className="flex items-center justify-between gap-[12px] flex-wrap py-[10px] border-b border-sapil-line last:border-b-0">
                  <span dir="ltr" className="font-[500]">
                    {formatPhoneNumber(phone.phoneE164)}
                  </span>
                  <span className="flex items-center gap-[12px]">
                    {asksToVerify && !phone.isVerified && verification.state?.phoneId !== phone.id ? (
                      <button
                        type="button"
                        className={linkBtn}
                        onClick={() => void verification.send(phone)}
                        aria-label={shop("account.verifyPhoneNamed", { name: formatPhoneNumber(phone.phoneE164) })}
                      >
                        {shop("account.verifyPhone")}
                      </button>
                    ) : null}
                    {phone.isPrimary ? <StatusPill status="PAID" label={t("account.profilePhonePrimary")} /> : null}
                    {!phone.isPrimary ? (
                      <button type="button" className={linkBtn} onClick={() => void phones.setPrimary.mutate(phone.id)}>
                        {t("account.profilePhoneMakePrimary")}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className={linkBtn}
                      onClick={() => void phones.remove.mutate(phone.id)}
                      aria-label={t("account.removeNamed", { name: formatPhoneNumber(phone.phoneE164) })}
                    >
                      {t("account.remove")}
                    </button>
                  </span>
                  {verification.state?.phoneId === phone.id ? (
                    <PhoneCodeForm verification={verification} state={verification.state} phone={phone} />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <form
            noValidate
            className="mt-[10px] flex items-end gap-[8px] flex-wrap"
            onSubmit={(event) => {
              event.preventDefault();
              if (!isValidMobile(newPhone)) return setPhoneError(t("account.authErrMobile"));
              setPhoneError(null);
              void phones.create.unwrap({ phone: newPhone }).then(() => setNewPhone(""));
            }}
          >
            <div className="flex-1 min-w-[220px]">
              <SapilPhoneField
                id="pf-phone"
                label={t("account.profilePhoneAdd")}
                value={newPhone}
                onChange={setNewPhone}
                error={phoneError ?? undefined}
              />
            </div>
            <Button aria-busy={Boolean(phones.create.isPending) || undefined} type="submit" variant="line" className="!h-[44px] !px-[18px] !text-[13px]" disabled={phones.create.isPending}>
              <BusyLabel busy={Boolean(phones.create.isPending)} status={t("account.saving")}>{t("account.save")}</BusyLabel>
            </Button>
          </form>
        </Card>
        <Card title={t("account.profileConsents")} headingLevel="h2" className={PROFILE_CARD}>
          {/* One switch per channel we send offers on; each saves at once (shared useCommunicationPreferences). */}
          <div id={COMMUNICATION_PREFERENCES_ID} className="flex flex-col gap-[12px]">
            <p className="text-[14px] text-sapil-ink-2">{t("account.profileConsentsLede")}</p>
            {prefs.loading ? <SapilSkeleton className="h-[44px]" /> : null}
            {prefs.failed ? <LoadError onRetry={prefs.retry} /> : null}
            {prefs.channels.map(({ channel, subscribed, text, needsPhone }) =>
              needsPhone && !subscribed ? (
                // No number to write to: the way to add one instead of a box that would be refused.
                <p key={channel} className="mt-[16px] flex flex-wrap items-center gap-x-[12px] gap-y-[4px] text-[14px] text-sapil-ink-2">
                  {t(`account.consent${channel}` as SapilCopyKey)}
                  <a href={`#${ACCOUNT_PHONES_ID}`} className={linkBtn}>
                    {shop("account.consent.phoneFirst")}
                  </a>
                </p>
              ) : (
                <Checkbox
                  key={channel}
                  checked={subscribed}
                  disabled={prefs.savingChannel === channel}
                  onChange={(event) => prefs.setSubscribed(channel, event.target.checked)}
                >
                  {text ?? t(`account.consent${channel}` as SapilCopyKey)}
                </Checkbox>
              ),
            )}
          </div>
        </Card>
        <SapilStockAlertsCard />
        <SapilSearchAlertsCard />
        <SapilAccountDeleteCard />
      </div>
    </AccountPage>
  );
}

/** The code we sent to a number of the account, to confirm it is the shopper's. Shop copy has every language. */
function PhoneCodeForm({
  verification,
  state,
  phone,
}: {
  verification: ReturnType<typeof usePhoneVerification>;
  state: NonNullable<ReturnType<typeof usePhoneVerification>["state"]>;
  phone: { id: string; phoneE164: string };
}) {
  const t = useSapilCopy();
  const shop = useShopTranslator();
  return (
    <form
      noValidate
      className="basis-full flex flex-col gap-[10px]"
      onSubmit={(event) => {
        event.preventDefault();
        void verification.confirm();
      }}
    >
      <CodeField
        id={`verify-${phone.id}`}
        autoFocus
        label={shop("account.verifyPhoneCode")}
        value={state.code}
        onChange={(event) => verification.setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
        error={state.error ?? undefined}
      />
      <div className="flex flex-wrap items-center gap-[12px]">
        <Button type="submit" variant="line" aria-busy={state.busy || undefined} disabled={state.busy}>
          {shop("account.verifyPhoneConfirm")}
        </Button>
        <button type="button" className={linkBtn} disabled={state.busy} onClick={() => void verification.send(phone, "WHATSAPP")}>
          {shop("account.verifyPhoneByWhatsApp")}
        </button>
        <button type="button" className={linkBtn} onClick={verification.cancel}>
          {t("account.cancel")}
        </button>
      </div>
    </form>
  );
}

/** "Back-in-stock alerts" with a stop button per product (D3-4b). Shop copy has both languages. */
function SapilStockAlertsCard() {
  const shop = useShopTranslator();
  const { list, cancel } = useStockAlerts();
  const items = list.data?.items ?? [];
  return (
    <Card title={shop("stockAlertsTitle")} headingLevel="h3">
      <p className="text-[14px] text-sapil-ink-2">{shop("stockAlertsBody")}</p>
      {list.isPending ? (
        <SapilSkeleton className="h-[44px]" />
      ) : list.isError ? (
        <LoadError onRetry={() => void list.refetch()} />
      ) : items.length === 0 ? (
        <p className="mt-[10px] text-sapil-ink-2">{shop("stockAlertsEmpty")}</p>
      ) : (
        <ul className="list-none" data-testid="account-stock-alerts">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-[12px] py-[10px] border-b border-sapil-line last:border-b-0">
              {item.slug ? (
                <SapilLink href={`/products/${item.slug}`} className="font-[500] hover:underline">
                  {item.productName}
                </SapilLink>
              ) : (
                <span className="font-[500]">{item.productName}</span>
              )}
              <button type="button" className={linkBtn} disabled={cancel.isPending} onClick={() => cancel.mutate(item.id)}>
                {shop("stockAlertsStop")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** "Search alerts": the searches the shopper asked to be emailed about. No card without one. */
function SapilSearchAlertsCard() {
  const shop = useShopTranslator();
  const { rows, stopping, stop } = useSearchAlerts();
  if (rows.length === 0) return null;
  return (
    <Card title={shop("searchAlertsTitle")} headingLevel="h3">
      <p className="text-[14px] text-sapil-ink-2">{shop("searchAlertsBody")}</p>
      <ul className="list-none" data-testid="account-search-alerts">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-[12px] py-[10px] border-b border-sapil-line last:border-b-0">
            <span>
              <span className="block font-[500]">{row.asked}</span>
              <span className="block text-[14px] text-sapil-ink-2">{row.state}</span>
            </span>
            <button type="button" className={linkBtn} disabled={stopping} onClick={() => stop(row.id)} aria-label={row.stopLabel}>
              {shop("searchAlertsStop")}
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Profile cards: a 16px heading, small grey labels, 14px values, fields 44px tall. */
const PROFILE_CARD = cx(
  "!rounded-[16px] !px-[20px] !py-[16px]",
  "[&>h2]:!text-[16px] [&>h2]:!mb-[6px]",
  "[&_input:not([type=checkbox])]:!h-[44px] [&_select]:!h-[44px] [&_[role=combobox]]:!h-[44px] [&_label]:!text-[13px] [&_li]:text-[14px]",
);

/** One profile row: the label in a narrow column, the value, an action at the end (label above it on phones). */
function ProfileRow({ label, action, children }: { label: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[150px_minmax(0,1fr)_auto] items-baseline gap-x-[16px] gap-y-[2px] border-t border-sapil-line py-[12px] first-of-type:border-t-0 max-600:grid-cols-[minmax(0,1fr)_auto]">
      <span className="text-[13px] text-sapil-ink-2 max-600:col-span-full">{label}</span>
      <div className="min-w-0 text-[14px] text-sapil-ink">{children}</div>
      {action ? <div className="justify-self-end">{action}</div> : <span />}
    </div>
  );
}

/* ——— addresses ——— */

function AddressForm({
  initial,
  isFirst,
  submitting,
  onCancel,
  onSubmit,
}: {
  initial?: StorefrontCustomerAddressView;
  isFirst: boolean;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: (values: AddressBookFormValues) => Promise<void>;
}) {
  const t = useSapilCopy();
  const shopT = useShopTranslator();
  const addressCountries = useAddressCountries(initial?.countryCode);
  const form = useForm<AddressBookFormValues>({
    resolver: zodResolver(addressBookSchema),
    defaultValues: {
      firstName: initial?.firstName ?? "",
      lastName: initial?.lastName ?? "",
      address1: initial?.address1 ?? "",
      address2: initial?.address2 ?? "",
      city: initial?.city ?? "",
      province: initial?.province ?? "",
      postalCode: initial?.postalCode ?? "",
      // A new address starts on the selected market's country (none while unknown: the field asks).
      countryCode: initial?.countryCode || addressCountries.marketCountry,
      phone: initial?.phoneE164 ?? "",
      isDefaultShipping: initial?.isDefaultShipping ?? isFirst,
      isDefaultBilling: initial?.isDefaultBilling ?? isFirst,
    },
  });
  const country = useWatch({ control: form.control, name: "countryCode" });
  const phone = useWatch({ control: form.control, name: "phone" });
  const province = useWatch({ control: form.control, name: "province" });
  // The country's regions from the backend (admin Settings → Address regions); a saved one stays listed.
  // A country without a list takes the region as text.
  const regionSet = useRegionSet(country);
  const regions = regionSet ? regionChoices(regionSet, province) : null;
  const errors = form.formState.errors;
  return (
    <Card title={initial ? t("account.addressesEditTitle") : t("account.addressesNew")} headingLevel="h3">
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGrid data-address-fields>
          <Field id="ad-first" autoComplete="given-name" label={t("account.profileFirstName")} {...form.register("firstName")} />
          <Field id="ad-last" autoComplete="family-name" label={t("account.profileLastName")} {...form.register("lastName")} />
          <SelectField
            id="ad-country"
            searchable
            label={t("account.addressesCountry")}
            name="countryCode"
            autoComplete="country"
            value={country ?? ""}
            onChange={(next) => form.setValue("countryCode", next, { shouldDirty: true })}
            options={addressCountries.options.map((c) => ({ value: c.code, label: c.name, keywords: [c.code] }))}
          />
          {regions ? (
            <SelectField
              id="ad-region"
              label={t("account.addressesRegion")}
              optional={t("account.optional")}
              name="province"
              autoComplete="address-level1"
              placeholder="—"
              value={province ?? ""}
              onChange={(next) => form.setValue("province", next, { shouldDirty: true })}
              options={regions.map((region) => ({ value: region, label: regionLabel(country, region, shopT) }))}
            />
          ) : (
            <Field
              id="ad-region"
              label={t("account.addressesRegion")}
              optional={t("account.optional")}
              autoComplete="address-level1"
              {...form.register("province")}
            />
          )}
          <Field
            id="ad-street"
            wide
            autoComplete="address-line1"
            label={t("account.addressesStreet")}
            {...form.register("address1")}
            error={errors.address1 ? t("checkout.streetError") : undefined}
          />
          <Field id="ad-apt" autoComplete="address-line2" label={t("account.addressesApartment")} optional={t("account.optional")} {...form.register("address2")} />
          <Field
            id="ad-city"
            autoComplete="address-level2"
            label={t("account.addressesCity")}
            {...form.register("city")}
            error={errors.city ? t("checkout.areaError") : undefined}
          />
          {countryUsesPostalCode(country) ? (
            <Field
              id="ad-postal"
              autoComplete="postal-code"
              label={t("account.addressesPostal")}
              optional={t("account.optional")}
              {...form.register("postalCode")}
            />
          ) : null}
          <SapilPhoneField
            id="ad-phone"
            label={t("account.addressesPhone")}
            value={phone ?? ""}
            onChange={(value) => form.setValue("phone", value, { shouldValidate: Boolean(errors.phone) })}
            error={errors.phone ? t("account.authErrMobile") : undefined}
            wide
          />
        </FieldGrid>
        <Checkbox {...form.register("isDefaultShipping")}>{t("account.addressesMakeDefault")}</Checkbox>
        <div className="flex gap-[12px] items-center mt-[18px]">
          <Button aria-busy={Boolean(submitting) || undefined} type="submit" disabled={submitting}>
            <BusyLabel busy={Boolean(submitting)} status={t("account.saving")}>{t("account.save")}</BusyLabel>
          </Button>
          <button type="button" className={linkBtn} onClick={onCancel}>
            {t("account.cancel")}
          </button>
        </div>
      </form>
    </Card>
  );
}

export function SapilAccountAddressesPage() {
  const t = useSapilCopy();
  const place = useAddressPlaceNames();
  const { list, create, update, remove, setDefault } = useCustomerAddresses();
  const [mode, setMode] = useState<"idle" | "create" | string>("idle");
  const [confirming, setConfirming] = useState<string | null>(null);
  const addresses = list.data ?? [];
  return (
    <AccountPage
      crumb={t("account.addressesTitle")}
      title={t("account.addressesTitle")}
      lede={t("account.addressesLede")}
      actions={
        mode === "idle" && addresses.length ? (
          <Button onClick={() => setMode("create")}>{t("account.addressesAdd")}</Button>
        ) : undefined
      }
    >
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <LoadError onRetry={() => void list.refetch()} />
      ) : (
        <div className="grid grid-cols-2 gap-[8px] items-start max-900:grid-cols-[minmax(0,1fr)]">
          {mode === "create" ? (
            <AddressForm
              isFirst={addresses.length === 0}
              submitting={create.isPending}
              onCancel={() => setMode("idle")}
              onSubmit={async (values) => {
                await create.unwrap(addressFormToDto(values));
                setMode("idle");
              }}
            />
          ) : null}
          {addresses.length === 0 && mode === "idle" ? (
            <div className="col-span-full">
              <EmptyStatePanel
                icon={MapPin}
                title={t("account.addressesNone")}
                body={t("account.dashAddressNone")}
                action={<Button onClick={() => setMode("create")}>{t("account.addressesAdd")}</Button>}
              />
            </div>
          ) : null}
          {addresses.map((address) =>
            mode === address.id ? (
              <AddressForm
                key={address.id}
                initial={address}
                isFirst={false}
                submitting={update.isPending}
                onCancel={() => setMode("idle")}
                onSubmit={async (values) => {
                  await update.unwrap({ addressId: address.id, dto: addressFormToDto(values) });
                  setMode("idle");
                }}
              />
            ) : (
              <Card key={address.id}>
                <div className="flex justify-between gap-[12px]">
                  <p className="text-[14px] leading-[1.55]">
                    <b>{address.fullName || [address.firstName, address.lastName].filter(Boolean).join(" ")}</b>
                    <br />
                    {[address.address1, address.address2].filter(Boolean).join(", ")}
                    <br />
                    {[
                      address.city,
                      place.region(address.countryCode, address.province),
                      address.postalCode,
                      place.country(address.countryCode, address.country),
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    {address.phoneE164 ? (
                      <>
                        <br />
                        <span dir="ltr">{formatPhoneNumber(address.phoneE164)}</span>
                      </>
                    ) : null}
                  </p>
                  {address.isDefaultShipping ? <StatusPill status="PAID" label={t("account.addressesDefault")} /> : null}
                </div>
                {confirming === address.id ? (
                  <div className="flex items-center gap-[12px] flex-wrap mt-[14px]" role="group">
                    <span className="text-[14px]">{t("account.addressesRemoveConfirm")}</span>
                    <Button
                      onClick={() => void remove.unwrap(address.id).finally(() => setConfirming(null))}
                      disabled={remove.isPending}
                      className="!h-[40px] !px-[16px] !text-[14px]"
                    >
                      {t("account.addressesYesRemove")}
                    </Button>
                    <button type="button" className={linkBtn} onClick={() => setConfirming(null)}>
                      {t("account.addressesKeep")}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-[16px] flex-wrap mt-[14px]">
                    <button
                      type="button"
                      className={linkBtn}
                      onClick={() => setMode(address.id)}
                      aria-label={t("account.editNamed", { name: address.address1 || address.city || "" })}
                    >
                      {t("account.edit")}
                    </button>
                    {!address.isDefaultShipping ? (
                      <button
                        type="button"
                        className={linkBtn}
                        onClick={() => setDefault.mutate({ addressId: address.id, target: "shipping" })}
                      >
                        {t("account.addressesMakeDefault")}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className={linkBtn}
                      onClick={() => setConfirming(address.id)}
                      aria-label={t("account.removeNamed", { name: address.address1 || address.city || "" })}
                    >
                      {t("account.remove")}
                    </button>
                  </div>
                )}
              </Card>
            ),
          )}
        </div>
      )}
    </AccountPage>
  );
}

/* ——— security ——— */

export function SapilAccountSecurityPage() {
  const t = useSapilCopy();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { form, submit } = useChangePassword({ onDone: () => setDone(true), onError: setError });
  const errors = form.formState.errors;
  return (
    <AccountPage crumb={t("account.securityTitle")} title={t("account.securityTitle")} lede={t("account.securityLede")}>
      <div className="max-w-[560px]">
        <Card title={t("account.securityChange")}>
          <p className="text-[14px] text-sapil-ink-2 mb-[18px]">{t("account.securityChangeLede")}</p>
          {error ? <FormMessage tone="error">{error}</FormMessage> : null}
          {done ? <FormMessage tone="ok">{t("account.securityDone")}</FormMessage> : null}
          <form noValidate onSubmit={submit} className="flex flex-col gap-[14px]">
            <PasswordField
              id="currentPassword"
              autoComplete="current-password"
              label={t("account.securityCurrent")}
              {...form.register("currentPassword")}
              error={errors.currentPassword ? t("account.securityErrCurrent") : undefined}
            />
            <PasswordField
              id="newPassword"
              autoComplete="new-password"
              label={t("account.securityNew")}
              {...form.register("newPassword")}
              error={errors.newPassword ? t("account.securityErrNew") : undefined}
            />
            <PasswordField
              id="confirmPassword"
              autoComplete="new-password"
              label={t("account.securityConfirm")}
              {...form.register("confirmPassword")}
              error={errors.confirmPassword ? t("account.securityErrConfirm") : undefined}
            />
            <Button type="submit" disabled={form.formState.isSubmitting || done} className="mt-[6px] w-fit">
              {form.formState.isSubmitting ? t("account.securitySubmitting") : t("account.securitySubmit")}
            </Button>
          </form>
        </Card>
        <p className="mt-[14px] text-[14px] text-sapil-ink-2">
          {richText(t("account.securityForgot"), {
            link: (
              <SapilLink href="/forgot-password" className="underline">
                {t("account.securityForgotLink")}
              </SapilLink>
            ),
          })}
        </p>
      </div>
    </AccountPage>
  );
}

/* ——— wishlist ——— */

export function SapilAccountWishlistPage() {
  const t = useSapilCopy();
  const wishlist = useAccountWishlist();
  const { remove } = useWishlistMutations();
  return (
    <AccountPage
      crumb={t("account.wishlistTitle")}
      title={t("account.wishlistTitle")}
      // Empty: the empty state below says it once (no repeated line under the title).
      lede={wishlist.total > 0 ? t("account.wishlistCount", { count: wishlist.total }) : undefined}
      actions={
        wishlist.total > 0 ? (
          wishlist.confirmClear ? (
            <span className="flex items-center gap-[12px]" role="group">
              <span className="text-[14px]">{t("account.wishlistClearConfirm")}</span>
              <Button onClick={wishlist.clearAll} disabled={wishlist.clear.isPending} className="!h-[40px] !px-[16px] !text-[14px]">
                {wishlist.clear.isPending ? t("account.wishlistClearing") : t("account.wishlistClearYes")}
              </Button>
              <button type="button" className={linkBtn} onClick={() => wishlist.setConfirmClear(false)}>
                {t("account.cancel")}
              </button>
            </span>
          ) : (
            <Button variant="line" onClick={() => wishlist.setConfirmClear(true)}>
              {t("account.wishlistClear")}
            </Button>
          )
        ) : undefined
      }
    >
      {wishlist.isLoading ? (
        <Loading />
      ) : wishlist.isError ? (
        <LoadError onRetry={() => void wishlist.refetch()} />
      ) : wishlist.cards.length === 0 ? (
        <EmptyStatePanel
          icon={Heart}
          title={t("account.wishlistEmptyTitle")}
          body={t("account.wishlistEmpty")}
          action={
            <Button href="/products" LinkComponent={SapilLink}>
              {t("account.dashShop")}
            </Button>
          }
        />
      ) : (
        <>
          <ul className="list-none grid grid-cols-4 gap-x-[24px] gap-y-[40px] max-1100:grid-cols-3 max-760:grid-cols-2" aria-busy={wishlist.isFetching}>
            {wishlist.cards.map(({ item, card }, index) => {
              const name = card?.title ?? item.product?.name ?? "";
              return (
                <li key={item.productId} className="relative">
                  {card ? (
                    <SapilProductCard
                      product={item.product?.isSellable === false ? { ...card, isSellable: false } : card}
                      imagePriority={index < 4 ? "eager" : "lazy"}
                      imageSizes="(max-width: 760px) 50vw, (max-width: 1100px) 33vw, 300px"
                      wishlist={false}
                    />
                  ) : (
                    <p className="text-sapil-ink-2">{t("account.wishlistUnavailable")}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => remove.mutate(item.productId)}
                    aria-label={t("account.wishlistRemove", { name })}
                    className={cx(linkBtn, "mt-[8px] !text-[13px]")}
                  >
                    {t("account.remove")}
                  </button>
                </li>
              );
            })}
          </ul>
          {wishlist.totalPages > 1 ? (
            <nav className="flex items-center justify-center gap-[12px] mt-[32px]" aria-label={t("account.wishlistTitle")}>
              {wishlist.page > 1 ? (
                <Button href={`/account/wishlist?page=${wishlist.page - 1}`} variant="line" LinkComponent={SapilLink}>
                  {t("account.wishlistPrev")}
                </Button>
              ) : null}
              <span className="text-[14px] text-sapil-muted">{t("account.wishlistPage", { page: wishlist.page, pages: wishlist.totalPages })}</span>
              {wishlist.page < wishlist.totalPages ? (
                <Button href={`/account/wishlist?page=${wishlist.page + 1}`} variant="line" LinkComponent={SapilLink}>
                  {t("account.wishlistNext")}
                </Button>
              ) : null}
            </nav>
          ) : null}
        </>
      )}
    </AccountPage>
  );
}

/* ——— reviews ——— */

const REVIEW_FILTERS: Array<{ value: string | null; label: SapilCopyKey }> = [
  { value: null, label: "account.reviewsAll" },
  { value: "APPROVED", label: "account.reviewsPublished" },
  { value: "PENDING", label: "account.reviewsPending" },
  { value: "REJECTED", label: "account.reviewsRejected" },
];

function reviewStatusLabel(t: SapilTranslator, status: string): string {
  const key = REVIEW_FILTERS.find((f) => f.value === status.toUpperCase())?.label;
  return key ? t(key) : statusText(t, status);
}

export function SapilAccountReviewsPage() {
  const t = useSapilCopy();
  const reviewsCopy = useReviewsCopy();
  const date = useSapilDate();
  const [status, setStatus] = useState<string | null>(null);
  const feed = useMyReviewsFeed(status);
  const { remove } = useReviewMutations();
  const items = useMemo(() => feed.data?.pages.flatMap((page) => page.items) ?? [], [feed.data]);
  // No reviews at all (unfiltered and empty): no filters, just the empty card.
  const noneAtAll = status == null && !feed.isError && (feed.isLoading || !items.length);
  return (
    <AccountPage crumb={t("account.reviewsTitle")} title={t("account.reviewsTitle")} lede={t("account.reviewsLede")}>
      {noneAtAll ? null : (
      <div className="flex gap-[8px] flex-wrap mb-[12px]" role="group" aria-label={t("account.reviewsTitle")}>
        {REVIEW_FILTERS.map((filter) => (
          <Chip key={filter.label} pressed={status === filter.value} onClick={() => setStatus(filter.value)}>
            {t(filter.label)}
          </Chip>
        ))}
      </div>
      )}
      {feed.isLoading && !items.length ? (
        <Loading />
      ) : feed.isError && !items.length ? (
        <LoadError onRetry={() => void feed.refetch()} />
      ) : !items.length ? (
        <EmptyStatePanel icon={Star} title={status ? t("account.reviewsEmptyFiltered") : t("account.reviewsEmpty")} />
      ) : (
        <ul className="list-none flex flex-col gap-[14px]">
          {items.map((review) => (
            <li key={review.reviewId}>
              <Card>
                <div className="flex justify-between gap-[12px] flex-wrap">
                  <div>
                    {review.product?.slug ? (
                      <SapilLink href={`/products/${review.product.slug}`} className="font-[500] hover:underline">
                        {review.product.name}
                      </SapilLink>
                    ) : (
                      <b className="font-[500]">{review.product?.name}</b>
                    )}
                    <div className="flex items-center gap-[10px] mt-[4px]">
                      <Stars rating={review.rating} label={reviewsCopy.rated(review.rating)} size={16} />
                      <small className="text-[13px] text-sapil-muted">{date(review.createdAt)}</small>
                    </div>
                  </div>
                  <StatusPill status={review.status === "APPROVED" ? "DELIVERED" : review.status} label={reviewStatusLabel(t, review.status)} />
                </div>
                {review.title ? <p className="font-[500] mt-[10px]">{review.title}</p> : null}
                {review.body ? <p className="text-sapil-ink-2 mt-[4px]">{review.body}</p> : null}
                <button
                  type="button"
                  className={cx(linkBtn, "mt-[12px] !text-[13px]")}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(review.reviewId)}
                >
                  {remove.isPending ? t("account.reviewsDeleting") : t("account.reviewsDelete")}
                </button>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {feed.hasNextPage ? (
        <div className="text-center mt-[20px]">
          <Button variant="line" onClick={() => void feed.fetchNextPage()} disabled={feed.isFetchingNextPage}>
            {t("account.reviewsMore")}
          </Button>
        </div>
      ) : null}
    </AccountPage>
  );
}

/* ——— returns & exchanges ——— */

export function SapilAccountAfterSalesPage() {
  const t = useSapilCopy();
  const shop = useShopCopy();
  // One list model with SA (D149): all requests newest first, kind and status filters.
  const list = useAfterSalesList();
  // Nothing at all (the unfiltered list is empty): no filters, one card that says how to start (owner 2026-12-30).
  const unfiltered = list.kind === AFTER_SALES_KIND_FILTERS[0].value && list.status === AFTER_SALES_STATUS_FILTERS[0].value;
  const noneAtAll = unfiltered && !list.failed && (list.loading || list.empty);
  const startLine = richText(t("account.returnsStart"), {
    link: (
      <SapilLink href="/account/orders" className="underline">
        {t("account.returnsOrdersLink")}
      </SapilLink>
    ),
  });
  if (noneAtAll) {
    return (
      <AccountPage crumb={t("account.returnsTitle")} title={t("account.returnsTitle")}>
        {list.loading ? (
          <Loading />
        ) : (
          <EmptyStatePanel
            icon={RotateCcw}
            title={shop(list.emptyKey)}
            body={startLine}
            action={<Button href="/account/orders" LinkComponent={SapilLink}>{t("account.returnsOrdersLink")}</Button>}
          />
        )}
      </AccountPage>
    );
  }
  return (
    <AccountPage crumb={t("account.returnsTitle")} title={t("account.returnsTitle")} lede={t("account.returnsLede")}>
      <div className="flex gap-[8px] flex-wrap mb-[12px]" role="group" aria-label={shop("afterSales.filter.kind")}>
        {AFTER_SALES_KIND_FILTERS.map((filter) => (
          <Chip key={filter.value} pressed={list.kind === filter.value} onClick={() => list.setKind(filter.value)}>
            {shop(filter.label)}
          </Chip>
        ))}
      </div>
      <div className="flex gap-[8px] flex-wrap mb-[20px]" role="group" aria-label={shop("afterSales.filter.status")}>
        {AFTER_SALES_STATUS_FILTERS.map((filter) => (
          <Chip key={filter.label} pressed={list.status === filter.value} onClick={() => list.setStatus(filter.value)}>
            {shop(filter.label)}
          </Chip>
        ))}
      </div>
      {list.loading ? (
        <Loading />
      ) : list.failed ? (
        <LoadError onRetry={list.retry} />
      ) : list.empty ? (
        <Card className="text-center">
          <p className="text-sapil-ink-2">{shop(list.emptyKey)}</p>
        </Card>
      ) : (
        // Each request opens its items; an exchange shows its price difference (pay or refund status).
        <ul className="list-none p-0 m-0 grid gap-[12px]">
          {list.rows.map((row) => (
            <li key={row.key}>
              {row.type === "return" ? <SapilReturnCard item={row.item} /> : <SapilExchangeCard item={row.item} />}
            </li>
          ))}
        </ul>
      )}
      {list.hasMore ? (
        <div className="text-center mt-[20px]">
          <Button variant="line" onClick={list.loadMore} disabled={list.loadingMore}>
            {t("account.returnsMore")}
          </Button>
        </div>
      ) : null}
      <p className="mt-[12px] text-[13px] text-sapil-ink-2">{startLine}</p>
    </AccountPage>
  );
}

/* ——— payments ——— */

const PAYMENT_FILTERS: Array<{ value: PaymentFilter; label: SapilCopyKey }> = [
  { value: "all", label: "account.paymentsAll" },
  { value: "paid", label: "account.paymentsPaid" },
  { value: "pending", label: "account.paymentsPendingFilter" },
  { value: "refunded", label: "account.paymentsRefunds" },
];

export function SapilPaymentsPage() {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const date = useSapilDate();
  const { query, filter, setFilter, rows, hasAny } = usePaymentHistory();
  return (
    <AccountPage crumb={t("account.paymentsTitle")} title={t("account.paymentsTitle")} lede={t("account.paymentsLede")}>
      {hasAny ? (
      <div className="flex gap-[8px] flex-wrap mb-[12px]" role="group" aria-label={t("account.paymentsTitle")}>
        {PAYMENT_FILTERS.map((f) => (
          <Chip key={f.value} pressed={filter === f.value} onClick={() => setFilter(f.value)}>
            {t(f.label)}
          </Chip>
        ))}
      </div>
      ) : null}
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <LoadError onRetry={() => void query.refetch()} />
      ) : !rows.length ? (
        hasAny ? (
          <EmptyStatePanel icon={CreditCard} title={t("account.paymentsNoneFiltered")} />
        ) : (
          <EmptyStatePanel icon={CreditCard} title={t("account.paymentsNone")} />
        )
      ) : (
        <ul className="list-none bg-sapil-white rounded-[24px] py-[6px] px-[20px]">
          {rows.map((order) => {
            // Paid on delivery and not collected yet: "Pay on delivery", never "Paid" (server's flag).
            const payStatus = shopperPaymentStatus(order);
            const payKey = `account.pay${payStatus.toUpperCase()}` as SapilCopyKey;
            const payLabel = t(payKey) === payKey ? statusText(t, payStatus) : t(payKey);
            const kind = paymentFilterOf(payStatus);
            return (
              <li key={order.orderId} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] gap-[16px] items-center py-[14px] border-b border-sapil-line last:border-b-0 text-[14px] max-900:grid-cols-[minmax(0,1fr)_auto]">
                <SapilLink href={`/account/orders/${encodeURIComponent(order.orderId)}`} className="font-[500] hover:underline" dir="ltr">
                  {orderDisplayNumber(order) ?? order.orderId.slice(0, 8).toUpperCase()}
                </SapilLink>
                <span className="text-sapil-ink-2">{date(order.createdAt)}</span>
                <span className={cx("font-[500] tabular-nums", kind ==="refunded" && "text-sapil-sale")}>
                  {money(Number(order.total), order.currency)}
                </span>
                <span className="flex items-center gap-[12px] justify-end">
                  <StatusPill status={kind === "paid" ? "PAID" : kind === "pending" ? "PAYMENT_PENDING" : order.paymentStatus} label={payLabel} />
                  {orderNeedsPaying(order) ? (
                    <SapilLink href={`/checkout/payment/cancel?orderId=${encodeURIComponent(order.orderId)}`} className={cx(linkBtn, "!text-[13px]")}>
                      {t("account.paymentsComplete")}
                    </SapilLink>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </AccountPage>
  );
}
