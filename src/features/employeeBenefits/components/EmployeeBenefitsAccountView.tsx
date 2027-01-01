"use client";

import { accountBlock, accountPageHeading, accountSectionTitle, accountText, accountTextMuted } from "@/styles/accountChrome";
import { titleWords } from "@/lib/i18n/wordCase";
import type { ReactNode } from "react";
import { PageLoading } from "@/components/ui/PageLoading";
import { AccountBreadcrumb } from "@/features/account/components/AccountBreadcrumb";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { accountContainer } from "@/features/account/constants/accountLayout";
import { accountBtnPrimary } from "@/features/account/constants/accountForm";
import { isPositiveServerMoney, websiteHoldLabel } from "../types/employeeCheckout";
import { useCartStore } from "@/stores/useCartStore";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AcceptInvitationForm } from "./AcceptInvitationForm";
import { useEmployeeBenefitsCopy } from "./useEmployeeBenefitsCopy";
import { ApiClientError } from "@/lib/api/apiError";
import { useEmployeeBenefitsAccount } from "../hooks/useEmployeeBenefitsAccount";
import {
  type EmployeeBenefitsView,
  type EmployeeContextView,
} from "../types/employeeBenefits";

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] p-5 in-[[data-brand=sapil]]:rounded-lg in-[[data-brand=sapil]]:border in-[[data-brand=sapil]]:border-sa-border in-[[data-brand=sapil]]:bg-page in-[[data-brand=sapil]]:shadow-none in-[[data-brand=sapil]]:py-6 in-[[data-brand=sapil]]:sm:px-7 in-[[data-brand=sapil]]:sm:py-7">{children}</div>
  );
}

function sameLegalEntity(left: string | null | undefined, right: string | null | undefined): boolean {
  return Boolean(left && right && left.trim().toUpperCase() === right.trim().toUpperCase());
}

function CartAllowanceNote() {
  const copy = useEmployeeBenefitsCopy();
  const t = useShopCopy();
  const checkout = useCartStore((state) => state.employeeCheckout);
  const allowance = checkout?.allowance;
  if (!checkout?.authorized) return null;
  const hold = websiteHoldLabel(allowance?.websiteHold, t);
  const showConsumption = checkout.pricingApplied && isPositiveServerMoney(allowance?.thisPurchaseConsumption);
  if (!hold && !showConsumption) return null;
  return (
    <Card>
      <p className={accountSectionTitle}>{copy.provisionalUse}</p>
      {showConsumption ? <p className="mt-2 text-body-sm text-sa-primary">{allowance?.thisPurchaseConsumption}</p> : null}
      {showConsumption && allowance?.projectedRemaining ? (
        <p className="mt-2 text-label text-sa-secondary">
          {copy.projectedRemaining}: {allowance.projectedRemaining}
          {allowance.projectedIsAuthoritative === true ? t("employee.authoritative") : t("employee.projectionOnly")}
        </p>
      ) : null}
      {showConsumption && isPositiveServerMoney(allowance?.otherProvisionalHolds) ? (
        <p className="mt-2 text-label text-sa-secondary">
          {t("employee.otherHolds", { amount: allowance?.otherProvisionalHolds ?? "" })}
        </p>
      ) : null}
      {hold ? <p className="mt-2 text-label text-sa-secondary">{hold}</p> : null}
      <p className="mt-3 text-caption leading-relaxed text-sa-secondary">
        {t("employee.notConfirmed")}
      </p>
    </Card>
  );
}

/** A label and its value, one hairline row. */
function StaffRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[var(--line)] py-3 first:border-t-0 first:pt-0 last:pb-0">
      <dt className={accountTextMuted}>{label}</dt>
      <dd className={`m-0 ${accountText}`}>{children}</dd>
    </div>
  );
}

/**
 * The linked staff account in one block (owner, 2027-01-01): who they are (name and role in normal
 * case, the staff number exactly as stored) and one plain line on the staff discount. No internal
 * records or figures.
 */
function ConnectedSummary({
  context,
  benefits,
}: {
  context: EmployeeContextView;
  benefits: EmployeeBenefitsView | undefined;
}) {
  const copy = useEmployeeBenefitsCopy();
  const t = useShopCopy();
  const sameRecord =
    !benefits?.legalEntityCode || sameLegalEntity(benefits.legalEntityCode, context.legalEntityCode);
  const scoped = sameRecord ? benefits : undefined;
  const reference = (sameRecord ? benefits?.personnelNumber : null) ?? context.personnelNumber;
  const employeeName = (sameRecord ? benefits?.fullName : null) ?? context.fullName;
  const role = scoped?.designation ?? null;
  const discountLine =
    scoped?.eligible === false
      ? copy.ineligible
      : scoped && scoped.benefits.length > 0
        ? t("employee.account.discountActive")
        : t("employee.account.discountNotSet");
  return (
    <div className="flex flex-col gap-5">
      <section className={`${accountBlock} max-w-[720px]`} aria-labelledby="staff-account-title">
        <h2 id="staff-account-title" className={accountSectionTitle}>
          {t("employee.account.title")}
        </h2>
        <dl className="m-0 mt-4">
          {employeeName ? <StaffRow label={t("employee.account.name")}>{titleWords(employeeName)}</StaffRow> : null}
          {reference ? (
            <StaffRow label={t("employee.account.number")}>
              <bdi dir="ltr">{reference}</bdi>
            </StaffRow>
          ) : null}
          {role ? <StaffRow label={t("employee.account.role")}>{titleWords(role)}</StaffRow> : null}
        </dl>
        <p className={`m-0 mt-4 border-t border-[var(--line)] pt-4 ${accountText}`}>{discountLine}</p>
      </section>
      <CartAllowanceNote />
    </div>
  );
}

function Unavailable({ status }: { status: string }) {
  const copy = useEmployeeBenefitsCopy();
  return (
    <Card>
      <p className={accountTextMuted}>{status}</p>
      <p className="mt-3 max-w-[520px] text-body-sm leading-relaxed text-sa-primary">{copy.unavailable}</p>
      <p className="mt-3 max-w-[520px] text-label leading-relaxed text-sa-secondary">{copy.support}</p>
      <AcceptInvitationForm />
    </Card>
  );
}

function AdminLinkNote() {
  const copy = useEmployeeBenefitsCopy();
  return (
    <Card>
      <p className="max-w-[560px] text-body-sm leading-relaxed text-sa-primary">{copy.adminLink}</p>
      <AcceptInvitationForm />
    </Card>
  );
}

export function EmployeeBenefitsAccountView() {
  const {
    link,
    context,
    benefits,
    isEmployee,
    zoneCode,
    legalEntityCode,
    bootstrapped,
    isAuthenticated,
  } = useEmployeeBenefitsAccount();
  const copy = useEmployeeBenefitsCopy();
  const t = useShopCopy();

  const currentLinkInEntity =
    Boolean(legalEntityCode) && sameLegalEntity(link.data?.legalEntityCode, legalEntityCode);
  const loadError = context.error ?? link.error;

  let body;
  if (!bootstrapped || !isAuthenticated) {
    body = <PageLoading labelKey={!bootstrapped ? "session" : "redirecting"} />;
  } else if (!zoneCode) {
    body = <PageLoading label={copy.waitingMarket} />;
  } else if (context.isPending || link.isPending) {
    body = <PageLoading label={t("employee.loading")} />;
  } else if (context.isError || link.isError) {
    const status = loadError instanceof ApiClientError ? loadError.status : 0;
    body = (
      <Card>
        <p className="text-body-sm text-sa-primary">
          {status === 403 ? copy.unavailable : copy.loadError}
        </p>
        {status !== 401 ? (
          <button
            type="button"
            className={`${accountBtnPrimary} mt-4`}
            onClick={() => {
              void context.refetch();
              void link.refetch();
            }}
          >
            {copy.retry}
          </button>
        ) : null}
      </Card>
    );
  } else if (isEmployee && context.data) {
    body = benefits.isError ? (
      <Card>
        <p className="text-body-sm text-sa-primary">{copy.loadError}</p>
        <button type="button" className={`${accountBtnPrimary} mt-4`} onClick={() => void benefits.refetch()}>
          {copy.retry}
        </button>
      </Card>
    ) : benefits.isPending ? (
      <PageLoading label={t("employee.loading")} />
    ) : (
      <ConnectedSummary context={context.data} benefits={benefits.data} />
    );
  } else if (
    currentLinkInEntity &&
    (link.data?.status === "SUSPENDED" || link.data?.status === "REVOKED")
  ) {
    body = <Unavailable status={link.data.status} />;
  } else {
    body = <AdminLinkNote />;
  }

  return (
    <AccountPageShell>
      <AccountBreadcrumb label={copy.title} />
      <div className={`${accountContainer} pb-2 pt-7 sm:pt-8`}>
        <h1 className={`${accountPageHeading} in-[[data-brand=sapil]]:text-title-lg in-[[data-brand=sapil]]:font-bold in-[[data-brand=sapil]]:leading-tight in-[[data-brand=sapil]]:sm:text-display-sm`}>
          {copy.title}
        </h1>
      </div>
      <div className={`${accountContainer} pb-16 pt-4`}>{body}</div>
    </AccountPageShell>
  );
}
