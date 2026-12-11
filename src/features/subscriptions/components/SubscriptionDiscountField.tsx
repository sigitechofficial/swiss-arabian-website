"use client";

import { useState, type FormEvent } from "react";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  couponApplied,
  couponAppliedCode,
  couponAppliedName,
  couponAppliedRemove,
  couponBox,
  couponError,
  couponForm,
  couponLabel,
} from "@/styles/cartChrome";
import { previewSubscriptionDiscount } from "../api/subscription.api";
import type { SubscriptionDiscountPreview } from "../types/subscription.types";
import { BusyLabel } from "@/components/ui/BusyContent";

/**
 * The subscription checkout's discount code (2026-12-01). Only codes made for subscriptions are
 * accepted (a shop code is refused with SUB_DISCOUNT_NOT_FOR_SUBSCRIPTIONS). The code is checked
 * here and sent with the sign-up, which reserves it; once the sign-up exists its code is fixed.
 */
export function SubscriptionDiscountField({
  zoneCode,
  planCode,
  authed,
  applied,
  signedUp,
  signedUpCode,
  onChange,
}: {
  zoneCode: string;
  planCode: string;
  authed: boolean;
  applied: SubscriptionDiscountPreview | null;
  /** True once the sign-up exists: its code (or none) can no longer change. */
  signedUp: boolean;
  signedUpCode: string | null;
  onChange: (preview: SubscriptionDiscountPreview | null) => void;
}) {
  const t = useShopCopy();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shownCode = signedUp ? signedUpCode : (applied?.code ?? null);

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = value.trim();
    if (!code || busy) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await previewSubscriptionDiscount({ zoneCode, planCode, code }));
      setValue("");
    } catch (err) {
      setError(getUserFacingErrorMessage(err, t("subs.discount.failed")));
    } finally {
      setBusy(false);
    }
  }

  // A sign-up made without a code: nothing to show or change.
  if (signedUp && !signedUpCode) return null;

  return (
    <div className={couponBox} data-subscription-discount="">
      <p className={couponLabel}>{t("subs.discount.label")}</p>
      {shownCode ? (
        <div className={couponApplied}>
          <div>
            <p className={couponAppliedName}>{t("subs.discount.applied")}</p>
            <p className={couponAppliedCode}>{shownCode}</p>
          </div>
          {signedUp ? null : (
            <button type="button" className={couponAppliedRemove} onClick={() => onChange(null)} disabled={busy}>
              {t("account.remove")}
            </button>
          )}
        </div>
      ) : null}
      {signedUp ? null : !authed ? (
        <p className="m-0 text-label text-[var(--muted)]">{t("subs.discount.signIn")}</p>
      ) : (
        <form className={couponForm} onSubmit={(event) => void apply(event)}>
          <input
            name="subscription-discount"
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="characters"
            autoCorrect="off"
            enterKeyHint="done"
            aria-label={t("subs.discount.label")}
            aria-invalid={error ? true : undefined}
            placeholder={t("subs.discount.placeholder")}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            disabled={busy}
          />
          <button aria-busy={Boolean(busy) || undefined} type="submit" disabled={busy || !value.trim()}>
            <BusyLabel busy={Boolean(busy)} status={t("loyalty.redeem.applying")}>{applied ? t("promotions.coupon.replace") : t("loyalty.redeem.apply")}</BusyLabel>
          </button>
        </form>
      )}
      {error ? (
        <p className={couponError} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
