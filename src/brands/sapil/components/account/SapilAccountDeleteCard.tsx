"use client";

import { useState } from "react";
import { AccountDeleteDialog } from "@/features/account/components/AccountDeleteDialog";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Button } from "../../ui";
import { Card } from "./AccountChrome";

/** Profile -> "Delete account" (624): a quiet red button; the window is the one every brand shares. */
export function SapilAccountDeleteCard() {
  const t = useShopCopy();
  const [open, setOpen] = useState(false);
  return (
    <Card title={t("account.delete")} headingLevel="h3">
      <p className="text-[14px] text-sapil-ink-2 mb-[14px]">{t("account.deleteText")}</p>
      <Button variant="line" className="!text-sapil-sale hover:!border-sapil-sale" onClick={() => setOpen(true)}>
        {t("account.delete")}
      </Button>
      {open ? <AccountDeleteDialog onClose={() => setOpen(false)} /> : null}
    </Card>
  );
}
