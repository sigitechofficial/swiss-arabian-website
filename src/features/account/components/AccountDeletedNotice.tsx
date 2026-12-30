"use client";

import { DecisionCard } from "@/components/ui/DecisionDialog";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAccountDeletedNotice } from "../accountDeletedNotice";

/**
 * The confirmation on the page the shopper lands on after deleting the account, in every brand. It
 * stays until it is closed: no email follows, so this is the only place that says it is done. The
 * region is always there, so screen readers hear the sentence when it arrives.
 */
export function AccountDeletedNotice() {
  const t = useShopCopy();
  const { shown, close } = useAccountDeletedNotice();
  return (
    <div role="status">
      {shown ? (
        <DecisionCard
          cardKey="account-deleted"
          title={t("account.deleteDone")}
          primary={{ label: t("account.deleteClose"), onClick: close }}
        />
      ) : null}
    </div>
  );
}
