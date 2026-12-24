"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useFailureToast } from "@/components/ui/Toaster";
import { useId, useState } from "react";
import { ContentModal } from "@/components/ui/ContentModal";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { pdpAdd } from "@/styles/pdpChrome";
import { cardAddButton } from "@/styles/productCard";
import { type StockAlertProduct, useStockAlert } from "../../hooks/useStockAlert";
import { BusyLabel } from "@/components/ui/BusyContent";

type StockAlertButtonProps = {
  product: StockAlertProduct;
  appearance?: "pdp" | "card";
};

export function StockAlertButton({ product, appearance = "pdp" }: StockAlertButtonProps) {
  const t = useShopCopy();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const emailId = useId();
  const { email, setEmail, busy, done, error, submit } = useStockAlert(product);
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(error, { inline: true });

  return (
    <>
      <button
        className={appearance === "card" ? cardAddButton : pdpAdd}
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
        // On a card the short words name their product (UAE-G903: a grid of identical "Notify me").
        aria-label={appearance === "card" ? t("stockAlert.notifyMeNamed", { name: product.title }) : undefined}
      >
        {appearance === "card" ? t("stockAlert.notifyMe") : t("stockAlert.notifyWhenAvailable")}
      </button>
      {/* The site's one content modal (owner 2026-12-12): each brand's look, one behaviour. */}
      <ContentModal
        open={open}
        onClose={() => setOpen(false)}
        title={t("stockAlert.title")}
        size="sm"
        closeLabel={t("stockAlert.close")}
        zIndexClass="z-[1300]"
      >
        <form onSubmit={(event) => void submit(event)} aria-labelledby={titleId}>
          <p id={titleId} className="m-0 text-body font-medium">
            {titleWords(product.title)}
          </p>
          {done ? (
            <p className="mt-6 mb-0 text-body leading-relaxed" role="status">
              {t("stockAlert.done", { email: email.trim() })}
            </p>
          ) : (
            <>
              <label className="mt-6 block text-label font-medium" htmlFor={emailId}>
                {t("stockAlert.emailLabel")}
              </label>
              <input
                id={emailId}
                className="mt-2 h-12 w-full rounded-[var(--brand-field-radius)] border border-[var(--brand-line)] bg-transparent px-4 text-body text-[var(--brand-ink)] outline-none focus:border-[var(--brand-ink)]"
                type="email"
                required
                autoComplete="email"
                placeholder={t("stockAlert.emailPlaceholder")}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              {error ? (
                <p className="mt-3 mb-0 text-label text-[var(--brand-accent)]" role="alert">
                  {error}
                </p>
              ) : null}
              <button
                aria-busy={Boolean(busy) || undefined}
                className="mt-4 h-12 w-full cursor-pointer rounded-[var(--brand-button-radius)] border-0 bg-[var(--brand-accent)] text-label font-semibold tracking-[0.08em] text-[var(--brand-on-accent)] uppercase disabled:opacity-60"
                type="submit"
                disabled={busy}
              >
                <BusyLabel busy={Boolean(busy)} status={t("stockAlert.saving")}>{t("stockAlert.notifyMe")}</BusyLabel>
              </button>
            </>
          )}
        </form>
      </ContentModal>
    </>
  );
}
