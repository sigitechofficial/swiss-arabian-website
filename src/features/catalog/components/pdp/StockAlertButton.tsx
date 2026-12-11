"use client";

import { useFailureToast } from "@/components/ui/Toaster";
import { type MouseEvent, useId, useState } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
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
      {/* One modal dialog (UAE-G373): focus kept inside, page behind inert, Escape closes. */}
      <ModalDialog open={open} onClose={() => setOpen(false)} labelledBy={titleId} className="z-[80]">
        <div
          className="pointer-events-auto grid h-full place-items-center bg-[rgb(26_21_18/0.46)] p-4"
          role="presentation"
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          }}
        >
          <form
            className="pointer-events-auto w-full max-w-[420px] rounded-2xl bg-white p-6 text-[#241f1b] shadow-[0_24px_80px_rgb(26_21_18/0.18)]"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => void submit(event)}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id={titleId} className="m-0 text-title-lg font-semibold tracking-[-0.02em]">
                  {t("stockAlert.title")}
                </h2>
                <p className="mt-2 mb-0 text-body font-medium">{product.title}</p>
              </div>
              <button
                type="button"
                className="pointer-events-auto cursor-pointer border-0 bg-transparent p-0 text-label text-[#8a7d72] underline"
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event: MouseEvent<HTMLButtonElement>) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setOpen(false);
                }}
              >
                {t("stockAlert.close")}
              </button>
            </div>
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
                  className="mt-2 h-12 w-full rounded-full border border-[#e4d8c8] px-4 text-body outline-none focus:border-[#241f1b]"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={t("stockAlert.emailPlaceholder")}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                {error ? (
                  <p className="mt-3 mb-0 text-label text-[#8c4435]" role="alert">
                    {error}
                  </p>
                ) : null}
                <button
                  aria-busy={Boolean(busy) || undefined}
                  className="mt-4 h-12 w-full cursor-pointer rounded-full border-0 bg-[#241f1b] text-label font-semibold tracking-[0.08em] text-white uppercase disabled:opacity-60"
                  type="submit"
                  disabled={busy}
                >
                  <BusyLabel busy={Boolean(busy)} status={t("stockAlert.saving")}>{t("stockAlert.notifyMe")}</BusyLabel>
                </button>
              </>
            )}
          </form>
        </div>
      </ModalDialog>
    </>
  );
}
