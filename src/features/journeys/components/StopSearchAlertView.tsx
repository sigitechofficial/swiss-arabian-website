"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { stopSearchWishByToken } from "@/features/search/api/searchWishes.service";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { nlPrimary } from "@/styles/newsletterChrome";

type Status = "idle" | "working" | "done" | "failed";

/**
 * Opened from the stop link of a "we have it" email (SEARCH-MKT). Like StopStockAlertView, the shopper
 * confirms with a button: mail scanners that prefetch links must not stop anything.
 */
export function StopSearchAlertView() {
  const copy = useShopCopy();
  const token = useSearchParams().get("token") ?? "";
  const [status, setStatus] = useState<Status>(token ? "idle" : "failed");

  const confirm = async () => {
    setStatus("working");
    try {
      const { ok } = await stopSearchWishByToken(token);
      setStatus(ok ? "done" : "failed");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-light">{copy("searchAlertStopTitle")}</h1>
      {status === "done" && <p role="status">{copy("searchAlertStopDone")}</p>}
      {status === "failed" && <p role="alert">{copy("searchAlertStopFailed")}</p>}
      {(status === "idle" || status === "working") && (
        <>
          <p>{copy("searchAlertStopBody")}</p>
          <button type="button" onClick={confirm} disabled={status === "working"} className={nlPrimary}>
            {copy("searchAlertStopAction")}
          </button>
        </>
      )}
      <LocaleLink href="/" className="text-sm underline">
        {copy("unsubscribeBack")}
      </LocaleLink>
    </div>
  );
}
