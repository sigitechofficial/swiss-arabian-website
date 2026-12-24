"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { DecisionDialog } from "@/components/ui/DecisionDialog";
import { toast } from "@/components/ui/Toaster";
import { performLogout } from "@/features/auth/lib/performLogout";
import { formatMoney } from "@/lib/format/money";
import { ApiClientError } from "@/lib/api/apiError";
import { useApiMutation, useApiQuery } from "@/lib/api/queryHooks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { customerAccountKeys } from "../api/customerAccount.keys";
import {
  deleteMyAccount,
  getAccountDeletionCheck,
  type AccountDeletionCheck,
} from "../api/customerAccount.service";
import { accountContainer } from "../constants/accountLayout";

/** What the shopper loses, in the order they read it (each one sentence of its own). */
const WHAT_HAPPENS = [
  "account.deleteWhatProfile",
  "account.deleteWhatSaved",
  "account.deleteWhatPoints",
  "account.deleteWhatEmails",
  "account.deleteWhatSignOut",
  "account.deleteWhatOrders",
] as const;

/** The open things that stop a deletion, as the server names them, and how each is worded. */
const BLOCKER_TEXT = {
  orders: "account.deleteBlocked.orders",
  returns: "account.deleteBlocked.returns",
  refunds: "account.deleteBlocked.refunds",
  exchanges: "account.deleteBlocked.exchanges",
  cancellations: "account.deleteBlocked.cancellations",
  subscriptions: "account.deleteBlocked.subscriptions",
  employeeLink: "account.deleteBlocked.employeeLink",
} as const;

/** The wording of an open kind; a kind the server adds later reads as "something in progress". */
function blockerText(kind: string) {
  return Object.hasOwn(BLOCKER_TEXT, kind)
    ? BLOCKER_TEXT[kind as keyof typeof BLOCKER_TEXT]
    : "account.deleteBlocked.other";
}

/** Where the shopper finishes each open thing. */
const BLOCKER_LINK: Record<string, string> = {
  orders: "/account/orders",
  returns: "/account/orders",
  refunds: "/account/orders",
  exchanges: "/account/orders",
  cancellations: "/account/orders",
  subscriptions: "/account/subscription",
};

const dangerOutline =
  "inline-flex min-h-11 items-center gap-2 rounded-md border border-red-600/60 bg-white px-4 text-label font-semibold text-red-700 transition-colors hover:border-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:bg-page";

/**
 * My Account -> Delete account (owner, 2026-12-21; was a text link that said "available soon").
 * A separate danger area; the window first checks what is still open (an order on its way, a
 * return, a subscription...) and lists it with where to finish it. When nothing is, it says
 * plainly what deleting does, asks for a typed word in the shopper's language, then deletes,
 * signs out and goes home. The server refuses again if something opened meanwhile.
 */
export function AccountDeleteSection() {
  const t = useShopCopy();
  const [open, setOpen] = useState(false);
  return (
    <section className={`${accountContainer} py-8`}>
      <div className="w-full max-w-[860px] rounded-lg border border-red-600/25 bg-white p-5 min-[600px]:p-6 dark:bg-page">
        <div className="flex flex-col gap-4 min-[600px]:flex-row min-[600px]:items-center min-[600px]:justify-between">
          <div className="min-w-0">
            <h2 className="m-0 text-body font-semibold text-sa-primary">{t("account.delete")}</h2>
            <p className="m-0 mt-1 text-caption text-sa-secondary">{t("account.deleteText")}</p>
          </div>
          <button type="button" className={`${dangerOutline} shrink-0 self-start min-[600px]:self-auto`} onClick={() => setOpen(true)}>
            <Trash2 size={16} aria-hidden="true" />
            {t("account.delete")}
          </button>
        </div>
      </div>
      {open ? <AccountDeleteDialog onClose={() => setOpen(false)} /> : null}
    </section>
  );
}

function AccountDeleteDialog({ onClose }: { onClose: () => void }) {
  const t = useShopCopy();
  const router = useLocaleRouter();
  const queryClient = useQueryClient();
  const fieldId = useId();
  const [typed, setTyped] = useState("");
  const check = useApiQuery(customerAccountKeys.deletionCheck(), getAccountDeletionCheck, {
    staleTime: 0,
    gcTime: 0,
  });
  const word = t("account.deleteWord");
  const matches = typed.trim().toLocaleUpperCase() === word.trim().toLocaleUpperCase();

  const remove = useApiMutation(() => deleteMyAccount(), {
    onSuccess: async () => {
      await performLogout();
      queryClient.clear();
      toast(t("account.deleteDone"), "success");
      router.replace("/");
    },
    onError: (error) => {
      if (error instanceof ApiClientError && error.code === "ACCOUNT_DELETION_BLOCKED") {
        // Something opened meanwhile (a new order): show what, from a fresh check.
        void check.refetch();
        return;
      }
      toast(t("account.deleteFailed"), "error");
    },
  });

  const state: AccountDeletionCheck | undefined = check.data;
  const blocked = Boolean(state && !state.canDelete);
  const ready = Boolean(state?.canDelete);
  const busy = Boolean(remove.isPending);
  const close = () => {
    if (!busy) onClose();
  };

  const title = (
    <>
      <span
        aria-hidden="true"
        className="mb-3 flex size-11 items-center justify-center rounded-full bg-red-50 text-red-700"
      >
        <AlertTriangle size={20} />
      </span>
      {blocked ? t("account.deleteBlockedTitle") : t("account.deleteTitle")}
    </>
  );

  const intro = check.isPending ? (
    <span role="status">{t("account.deleteChecking")}</span>
  ) : check.isError ? (
    <span role="alert" className="text-red-700">
      {t("account.deleteFailed")}
    </span>
  ) : blocked ? (
    t("account.deleteBlockedIntro")
  ) : (
    t("account.deleteIntro")
  );

  return (
    <DecisionDialog
      open
      title={title}
      intro={intro}
      onDismiss={close}
      primary={
        ready
          ? {
              label: t("account.deleteConfirm"),
              onClick: () => remove.mutate(),
              disabled: !matches,
              busy,
              busyStatus: t("account.deleting"),
              tone: "danger",
            }
          : undefined
      }
      secondary={{ label: ready ? t("account.cancel") : t("account.deleteClose"), onClick: close }}
    >
      {blocked && state ? (
        <>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {state.blockers.map((blocker) => {
              const href = BLOCKER_LINK[blocker.kind];
              return (
                <li
                  key={blocker.kind}
                  className="flex items-center justify-between gap-3 rounded-[var(--brand-field-radius)] border border-[var(--brand-line)] px-3 py-2.5 text-body-sm"
                >
                  <span dir="auto">{t(blockerText(blocker.kind), { count: blocker.count })}</span>
                  {href ? (
                    <LocaleLink href={href} className="shrink-0 font-semibold text-terra hover:underline" onClick={onClose}>
                      {t("account.deleteBlockedView")}
                    </LocaleLink>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <p dir="auto" className="m-0 mt-4 text-caption text-[var(--brand-muted)]">
            {t("account.deleteBlockedHelp")}
          </p>
        </>
      ) : ready ? (
        <>
          {/* Money the shopper still has: said on its own, before the list (never found out later). */}
          {(state?.storeCredit ?? []).map((credit) => (
            <p
              key={credit.currencyCode}
              dir="auto"
              className="m-0 mb-3 rounded-md border border-red-600/25 bg-red-50 px-3 py-2.5 text-body-sm font-semibold text-red-700"
            >
              {t("account.deleteStoreCredit", { amount: formatMoney(Number(credit.balance), credit.currencyCode) })}
            </p>
          ))}
          <ul className="m-0 flex list-disc flex-col gap-1.5 ps-5 text-body-sm">
            {WHAT_HAPPENS.map((key) => (
              <li key={key} dir="auto">
                {t(key)}
              </li>
            ))}
          </ul>
          <label htmlFor={fieldId} className="mt-5 block text-label font-semibold" dir="auto">
            {t("account.deleteTypeLabel", { word })}
          </label>
          <input
            id={fieldId}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={busy}
            className="mt-2 h-11 w-full rounded-md border border-sa-input bg-white px-3.5 text-body-sm text-sa-primary outline-none focus-visible:border-red-700 dark:bg-page"
          />
        </>
      ) : null}
    </DecisionDialog>
  );
}
