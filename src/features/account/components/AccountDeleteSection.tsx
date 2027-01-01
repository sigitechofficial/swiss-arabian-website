"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { AccountDeleteDialog } from "./AccountDeleteDialog";
import { accountBlock, accountButtonOutline, accountSectionTitle, accountTextMuted } from "@/styles/accountChrome";

/**
 * My Account -> Delete account (owner, 2026-12-21; was a text link that said "available soon"): Swiss
 * Arabian's separate danger area. The window it opens is shared by every brand (AccountDeleteDialog).
 */
export function AccountDeleteSection() {
  const t = useShopCopy();
  const [open, setOpen] = useState(false);
  return (
    <section>
      <div className={`${accountBlock} w-full dark:bg-page`}>
        <div className="flex flex-col gap-4 min-[600px]:flex-row min-[600px]:items-center min-[600px]:justify-between">
          <div className="min-w-0">
            <h2 className={accountSectionTitle}>{t("account.delete")}</h2>
            <p className={`m-0 mt-1 ${accountTextMuted}`}>{t("account.deleteText")}</p>
          </div>
          <button type="button" className={`${accountButtonOutline} self-start min-[600px]:self-auto`} onClick={() => setOpen(true)}>
            <Trash2 size={16} aria-hidden="true" />
            {t("account.delete")}
          </button>
        </div>
      </div>
      {open ? <AccountDeleteDialog onClose={() => setOpen(false)} /> : null}
    </section>
  );
}
