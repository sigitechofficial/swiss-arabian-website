"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { BellRing } from "lucide-react";
import { MediaImage } from "@/components/ui/MediaImage";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import type { StorefrontStockAlertView } from "../api/customerAccount.service";
import { accountLinkBtn } from "../constants/accountForm";
import { useStockAlerts } from "../hooks/useStockAlerts";
import { tileGround, photoCorner } from "@/styles/productCard";

/** "Stop alert": the outlined button of the account page, compact beside a product. */
const stopBtn =
  "inline-flex min-h-10 shrink-0 items-center justify-center rounded-md border border-sa-border bg-white px-3.5 text-caption font-semibold text-sa-primary transition-colors hover:border-terra hover:text-terra focus-visible:border-terra disabled:opacity-60 dark:bg-page";

/**
 * "Back-in-stock alerts": the products the shopper asked to be emailed about, each as a small
 * product row (picture, name, when they asked) with a button to stop it (owner, 2026-12-21: the
 * list was plain text). Stopping one never touches other alerts or marketing consent (D3-4b).
 */
export function AccountStockAlertsSection() {
  const t = useShopCopy();
  const { list, cancel } = useStockAlerts();
  const items = list.data?.items ?? [];

  return (
    <div data-testid="account-stock-alerts">
      <p className="max-w-[660px] text-caption text-sa-secondary">{t("stockAlertsBody")}</p>
      {list.isPending ? null : list.isError ? (
        <p className="mt-4 text-caption text-red-600">{getUserFacingErrorMessage(list.error)}</p>
      ) : items.length === 0 ? (
        <div className="mt-4 flex flex-col items-start gap-4 rounded-lg border border-dashed border-sa-border bg-white/60 p-5 min-[600px]:flex-row min-[600px]:items-center dark:bg-page">
          <span
            aria-hidden="true"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-section-soft text-terra"
          >
            <BellRing size={20} />
          </span>
          <p className="m-0 flex-1 text-label text-sa-secondary">{t("stockAlertsEmpty")}</p>
          <LocaleLink href="/collections" className={accountLinkBtn}>
            {t("stockAlertsBrowse")}
          </LocaleLink>
        </div>
      ) : (
        <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
          {items.map((item) => (
            <StockAlertRow
              key={item.id}
              item={item}
              stopping={cancel.isPending}
              onStop={() => cancel.mutate(item.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function StockAlertRow({
  item,
  stopping,
  onStop,
}: {
  item: StorefrontStockAlertView;
  stopping: boolean;
  onStop: () => void;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const asked = new Date(item.createdAt);
  const date = Number.isNaN(asked.getTime())
    ? null
    : new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "short", year: "numeric" }).format(asked);
  const href = item.slug ? `/products/${item.slug}` : null;
  const picture = (
    <span className={`${tileGround} relative block size-16 shrink-0 overflow-hidden ${photoCorner} bg-section-soft`}>
      {item.imageUrl ? (
        <MediaImage src={item.imageUrl} alt="" fill sizes="64px" className="object-contain" />
      ) : null}
    </span>
  );

  return (
    <li className="flex items-center gap-4 rounded-lg border border-sa-border bg-white p-3 dark:bg-page">
      {href ? (
        <LocaleLink href={href} tabIndex={-1} aria-hidden="true" className="shrink-0">
          {picture}
        </LocaleLink>
      ) : (
        picture
      )}
      <div className="min-w-0 flex-1">
        {href ? (
          <LocaleLink
            href={href}
            className="line-clamp-2 text-label font-semibold text-sa-primary hover:text-terra hover:underline"
          >
            {titleWords(item.productName)}
          </LocaleLink>
        ) : (
          <span className="line-clamp-2 text-label font-semibold text-sa-primary">{titleWords(item.productName)}</span>
        )}
        {date ? <p className="m-0 mt-1 text-caption text-sa-secondary">{t("stockAlertsSince", { date })}</p> : null}
      </div>
      <button
        type="button"
        className={stopBtn}
        disabled={stopping}
        onClick={onStop}
        aria-label={t("stockAlertsStopNamed", { name: item.productName })}
      >
        {t("stockAlertsStop")}
      </button>
    </li>
  );
}
