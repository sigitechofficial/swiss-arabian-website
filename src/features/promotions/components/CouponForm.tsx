"use client";

import { formatMoney } from "@/lib/format/money";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCouponForm } from "../hooks/useCouponForm";
import {
  couponApplied,
  couponAppliedAmt,
  couponAppliedCode,
  couponAppliedName,
  couponAppliedRemove,
  couponError,
  couponForm,
} from "@/styles/cartChrome";
import { BusyLabel } from "@/components/ui/BusyContent";
import { CouponFold } from "./CouponFold";

/** `foldable`: one line until opened (desktop checkout summary, QA-73). */
export function CouponForm({ foldable = false }: { foldable?: boolean } = {}) {
  const t = useShopCopy();
  const {
    cartId,
    currency,
    applied,
    appliedView,
    appliedIsFixedBxgy,
    cutNote,
    value,
    setCode,
    code,
    fieldError,
    signIn,
    applying,
    removing,
    busy,
    onApply,
    onRemove,
  } = useCouponForm();

  return (
    <CouponFold label={t("promotions.coupon.label")} foldable={foldable} open={Boolean(applied?.code)}>
      {applied?.code ? (
        <div className={couponApplied}>
          <div>
            <p className={couponAppliedName}>
              {appliedView?.label || applied.code}
            </p>
            <p className={couponAppliedCode}>{applied.code}</p>
            {cutNote ? <p className="m-0 mt-0.5 text-caption text-[var(--ink-2)]">{cutNote}</p> : null}
          </div>
          {appliedView?.amount != null && appliedView.amount > 0 ? (
            <span className={couponAppliedAmt} dir="ltr">
              {appliedIsFixedBxgy
                ? t("promotions.applied.amount", { amount: formatMoney(appliedView.amount, currency) })
                : `−${formatMoney(appliedView.amount, currency)}`}
            </span>
          ) : appliedView?.status ? (
            <span className={couponAppliedAmt}>{appliedView.status}</span>
          ) : null}
          <button
            aria-busy={Boolean(removing) || undefined}
            type="button"
            className={couponAppliedRemove}
            onClick={() => void onRemove()}
            disabled={busy}
          >
            <BusyLabel busy={Boolean(removing)} status={t("loyalty.redeem.removing")}>{t("account.remove")}</BusyLabel>
          </button>
        </div>
      ) : null}
      <form className={couponForm} onSubmit={(e) => void onApply(e)}>
        <input
          name="coupon"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="characters"
          autoCorrect="off"
          enterKeyHint="done"
          aria-label={t("promotions.coupon.label")}
          aria-invalid={fieldError ? true : undefined}
          placeholder={
            applied?.code ? t("promotions.coupon.replacePlaceholder") : t("promotions.coupon.placeholder")
          }
          value={value}
          onChange={(e) => setCode(e.target.value)}
          disabled={busy || !cartId}
        />
        <button aria-busy={Boolean(applying) || undefined} type="submit" disabled={busy || !cartId || !code.trim()}>
          <BusyLabel busy={Boolean(applying)} status={t("loyalty.redeem.applying")}>{applied?.code ? t("promotions.coupon.replace") : t("loyalty.redeem.apply")}</BusyLabel>
        </button>
      </form>
      {fieldError ? (
        <p className={couponError} role="alert">
          {fieldError}
        </p>
      ) : null}
      {signIn ? (
        <p className="mt-2 text-label" role="status" data-coupon-sign-in="">
          {t("promotions.coupon.signInToUse", { code: signIn.code })}{" "}
          <LocaleLink href={signIn.href} className="font-semibold underline">
            {t("promotions.coupon.signInLink")}
          </LocaleLink>
        </p>
      ) : null}
    </CouponFold>
  );
}
