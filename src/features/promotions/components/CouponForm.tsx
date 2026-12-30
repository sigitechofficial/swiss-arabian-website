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
    codes,
    replacedNote,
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
    <CouponFold label={t("promotions.coupon.label")} foldable={foldable} open={codes.length > 0}>
      {codes.length > 0 ? (
        <ul className="m-0 list-none p-0" aria-label={t("promotions.coupon.listLabel")}>
          {codes.map((row) => (
            <li key={row.code} className={couponApplied}>
              <div className="min-w-0">
                <p className={couponAppliedName}>{row.label}</p>
                <p className={couponAppliedCode}>{row.code}</p>
                {row.note ? <p className="m-0 mt-0.5 text-caption text-[var(--ink-2)]">{row.note}</p> : null}
              </div>
              {row.amount != null ? (
                <span className={couponAppliedAmt} dir="ltr">
                  {row.fixedBxgy
                    ? t("promotions.applied.amount", {
                        amount: formatMoney(row.amount, currency),
                      })
                    : `−${formatMoney(row.amount, currency)}`}
                </span>
              ) : row.status ? (
                <span className={couponAppliedAmt}>{row.status}</span>
              ) : null}
              <button
                aria-busy={removing === row.code || undefined}
                type="button"
                className={couponAppliedRemove}
                onClick={() => void onRemove(row.code)}
                disabled={busy}
                aria-label={t("promotions.coupon.removeCode", {
                  code: row.code,
                })}
              >
                <BusyLabel busy={removing === row.code} status={t("loyalty.redeem.removing")}>
                  {t("account.remove")}
                </BusyLabel>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {replacedNote ? (
        <p className="m-0 mb-2 text-caption text-[var(--ink-2)]" role="status">
          {replacedNote}
        </p>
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
          placeholder={codes.length > 0 ? t("promotions.coupon.addPlaceholder") : t("promotions.coupon.placeholder")}
          value={value}
          onChange={(e) => setCode(e.target.value)}
          disabled={busy || !cartId}
        />
        <button aria-busy={Boolean(applying) || undefined} type="submit" disabled={busy || !cartId || !code.trim()}>
          <BusyLabel busy={Boolean(applying)} status={t("loyalty.redeem.applying")}>
            {t("loyalty.redeem.apply")}
          </BusyLabel>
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
