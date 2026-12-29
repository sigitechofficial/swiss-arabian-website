"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { accountContainer } from "../constants/accountLayout";
import { AccountDeleteDialog } from "./AccountDeleteDialog";

const dangerOutline =
  "inline-flex min-h-11 items-center gap-2 rounded-md border border-red-600/60 bg-white px-4 text-label font-semibold text-red-700 transition-colors hover:border-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:bg-page";

/**
 * My Account -> Delete account (owner, 2026-12-21; was a text link that said "available soon"): Swiss
 * Arabian's separate danger area. The window it opens is shared by every brand (AccountDeleteDialog).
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
