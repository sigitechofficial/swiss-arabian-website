"use client";

import { formatMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  isPositiveServerMoney,
  staffAccountingStageLabel,
  staffPricingIsPayable,
  websiteHoldLabel,
  type EmployeeCheckoutView,
  type StaffLineStatus,
  type StaffQuoteLineView,
} from "../types/employeeCheckout";

function money(value: string | null, currency: string | null): string {
  if (!value) return "—";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return value;
  return formatMoney(amount, currency);
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd dir="ltr">{value}</dd>
    </div>
  );
}

function rateSuffix(rate: string | null | undefined): string {
  if (!rate || !isPositiveServerMoney(rate.includes("%") ? rate.replace("%", "") : rate)) return "";
  return rate.includes("%") ? ` ${rate}` : ` ${rate}%`;
}

function lineCarriesDiscount(status: StaffLineStatus | null): boolean {
  return status === "APPLIED" || status === "NOT_APPLIED" || status === "BLOCKED_BY_PROMOTION";
}

/** "50.00" or "50.00%" → "50". */
function percentText(rate: string | null | undefined): string {
  if (!rate) return "";
  const value = Number(rate.replace("%", ""));
  return Number.isFinite(value) && value > 0 ? String(value) : "";
}

function LineRow({
  line,
  currency,
  itemNames,
}: {
  line: StaffQuoteLineView;
  currency: string | null;
  itemNames?: Readonly<Record<string, string>>;
}) {
  const t = useShopCopy();
  // Show the same product name as the basket line; the SKU is only a fallback.
  const name = (line.ref ? itemNames?.[line.ref] : undefined) ?? line.sku ?? t("employee.summary.item");
  const nameNode = (
    <p className="text-[13px] font-medium text-sa-primary">
      <bdi>{name}</bdi>
    </p>
  );
  if (!lineCarriesDiscount(line.status)) {
    return (
      <li className="border-t border-sa-border py-3 first:border-t-0">
        {nameNode}
        <p className="mt-1 text-[12px] text-sa-secondary">
          {t("employee.summary.noAgreement", { price: money(line.originalUnitPrice, currency) })}
        </p>
      </li>
    );
  }
  if (line.status === "BLOCKED_BY_PROMOTION") {
    return (
      <li className="border-t border-sa-border py-3 first:border-t-0">
        {nameNode}
        <p className="mt-1 text-[12px] text-sa-secondary">{t("employee.summary.lineBlocked")}</p>
      </li>
    );
  }
  const rate = percentText(line.percent);
  const afterPromotion =
    line.originalLineTotal && isPositiveServerMoney(line.promotionAmount)
      ? String(Number(line.originalLineTotal) - Number(line.promotionAmount))
      : null;
  if (line.originalLineTotal) {
    return (
      <li className="border-t border-sa-border py-3 first:border-t-0">
        {nameNode}
        {rate ? (
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.08em] text-sa-primary">
            {t("employee.summary.rateTag", { rate })}
          </p>
        ) : null}
        <dl className="mt-2 grid gap-1 text-[13px] text-sa-secondary">
          <Row label={t("employee.summary.stepOriginal")} value={money(line.originalLineTotal, currency)} />
          {afterPromotion ? (
            <Row label={t("employee.summary.stepPromotion")} value={money(afterPromotion, currency)} />
          ) : null}
          <div className="flex justify-between gap-3 font-semibold text-sa-primary">
            <dt>{t("employee.summary.stepStaff")}</dt>
            <dd dir="ltr">{money(line.finalLineTotal, currency)}</dd>
          </div>
        </dl>
      </li>
    );
  }
  return (
    <li className="flex items-start justify-between gap-4 border-t border-sa-border py-3 first:border-t-0">
      <div className="min-w-0">
        {nameNode}
        {rate ? (
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.08em] text-sa-primary">
            {t("employee.summary.rateTag", { rate })}
          </p>
        ) : null}
      </div>
      <div className="shrink-0 text-end">
        <p className="text-[12px] text-sa-muted line-through" dir="ltr">
          {money(line.originalUnitPrice, currency)}
        </p>
        <p className="text-[14px] font-semibold text-sa-primary" dir="ltr">
          {money(line.finalLineTotal, currency)}
        </p>
      </div>
    </li>
  );
}

function hasApplicableDiscount(checkout: EmployeeCheckoutView): boolean {
  if (!checkout.eligible) return false;
  if (checkout.pricingApplied) return true;
  if (isPositiveServerMoney(checkout.breakdown.quotedStaffDiscount)) return true;
  return checkout.lines.some((line) => line.status === "APPLIED" || line.status === "NOT_APPLIED" || line.status === "BLOCKED_BY_PROMOTION");
}

/** Reads the Backend staffPurchase quote. Does not change the payable cart or checkout total. */
export function StaffDiscountSummary({
  checkout,
  currency,
  surface = "cart",
  itemNames,
}: {
  checkout: EmployeeCheckoutView | null;
  currency: string | null;
  /** Personnel numbers are never shown. Kept so older call sites still type-check. */
  showReference?: boolean;
  surface?: "cart" | "checkout" | "order";
  /** Basket line id → product name, so a line reads like it does in the basket. */
  itemNames?: Readonly<Record<string, string>>;
}) {
  const t = useShopCopy();
  if (!checkout?.authorized) return null;
  return <StaffDiscountDetails checkout={checkout} currency={currency} surface={surface} itemNames={itemNames} t={t} />;
}

function StaffDiscountDetails({
  checkout,
  currency,
  surface,
  itemNames,
  t,
}: {
  checkout: EmployeeCheckoutView;
  currency: string | null;
  surface: "cart" | "checkout" | "order";
  itemNames?: Readonly<Record<string, string>>;
  t: Translator;
}) {
  // Allowance bookkeeping (hold / stage) is for the order record only; the basket stays about the price.
  const holdLabel = surface === "order" ? websiteHoldLabel(checkout.allowance?.websiteHold, t) : null;
  const stageLabel = surface === "order" ? staffAccountingStageLabel(checkout.accountingStage, t) : null;
  const pricingUnavailable =
    checkout.retailMirror === "UNAVAILABLE" || checkout.allowanceLedger === "UNAVAILABLE";
  const unavailableCopy =
    checkout.retailMirror === "UNAVAILABLE" && checkout.allowanceLedger === "UNAVAILABLE"
      ? t("employee.summary.unavailableBoth")
      : checkout.allowanceLedger === "UNAVAILABLE"
        ? t("employee.summary.unavailableLedger")
        : t("employee.summary.unavailableRetail");

  const header = (
    <>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-sa-muted">{t("employee.summary.title")}</p>
      {checkout.affiliationName ? (
        <p className="mt-1 text-[15px] font-semibold text-sa-primary">{checkout.affiliationName}</p>
      ) : null}
    </>
  );

  if (!hasApplicableDiscount(checkout)) {
    return (
      <section className="rounded-lg border border-sa-border px-4 py-4" aria-label={t("employee.summary.title")}>
        {header}
        <p className="mt-3 text-[13px] text-sa-primary">
          {pricingUnavailable ? unavailableCopy : t("employee.summary.notAvailable")}
        </p>
        {holdLabel ? (
          <p className="mt-2 text-[13px] text-sa-secondary" role="status">
            {holdLabel}
          </p>
        ) : null}
      </section>
    );
  }

  // The discount is in the total when pricing was applied and the website may take the order
  // (D365 posting can still be pending; that is not the shopper's concern).
  const inTotal =
    checkout.pricingApplied &&
    (staffPricingIsPayable(checkout) || checkout.platformPurchase === "ALLOWED_D365_POSTING_PENDING");
  const breakdown = checkout.breakdown;
  const promotionWins = checkout.stacking === "CONFLICT_NOT_STACKED";
  const allowanceShort = checkout.allowance?.fits === false;
  const discountValue = isPositiveServerMoney(breakdown.staffDiscount)
    ? breakdown.staffDiscount
    : breakdown.quotedStaffDiscount;

  // One short sentence says where things stand.
  let note: string;
  if (pricingUnavailable) note = unavailableCopy;
  else if (inTotal && promotionWins) note = t("employee.summary.appliedWithPromotion");
  else if (inTotal) note = t("employee.summary.appliedNote");
  else if (promotionWins) note = t("employee.summary.promotionPriority");
  else if (allowanceShort) note = t("employee.summary.allowanceShort");
  else note = t("employee.summary.previewOnly");

  return (
    <section className="rounded-lg border border-sa-border px-4 py-4" aria-label={t("employee.summary.title")}>
      {header}
      <p className="mt-3 text-[13px] leading-relaxed text-sa-secondary" role="status">
        {note}
      </p>
      {stageLabel ? (
        <p className="mt-2 text-[13px] text-sa-secondary" role="status">
          {stageLabel}
        </p>
      ) : null}
      {holdLabel && holdLabel !== stageLabel ? (
        <p className="mt-2 text-[13px] text-sa-secondary" role="status">
          {holdLabel}
        </p>
      ) : null}
      {checkout.lines.length > 0 ? (
        <ul className="mt-3">
          {checkout.lines.map((line, index) => (
            <LineRow key={`${line.sku ?? "line"}-${index}`} line={line} currency={currency} itemNames={itemNames} />
          ))}
        </ul>
      ) : null}
      <dl className="mt-3 grid gap-1 border-t border-sa-border pt-3 text-[13px] text-sa-secondary">
        {isPositiveServerMoney(discountValue) ? (
          <Row
            label={inTotal ? t("employee.summary.discount") : t("employee.summary.discountPreview")}
            value={money(discountValue, currency)}
          />
        ) : null}
        {isPositiveServerMoney(breakdown.promotionDiscount) ? (
          <Row label={t("employee.summary.otherPromotions")} value={money(breakdown.promotionDiscount, currency)} />
        ) : null}
      </dl>
    </section>
  );
}
