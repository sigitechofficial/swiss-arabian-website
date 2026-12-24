"use client";

import { useEffect, useState } from "react";
import { fetchProductBySlug } from "@/features/catalog/api/catalog.service";
import { type StockAlertProduct, useStockAlert } from "@/features/catalog/hooks/useStockAlert";
import { useAssistantCopy } from "@/features/assistant/assistantCopy";
import { useAuthStore } from "@/stores/useAuthStore";
import type { AssistantCard } from "../types";
import { displayProductName } from "./productName";
import { BusyLabel } from "@/components/ui/BusyContent";

/**
 * "Email me when it's available", inside the chat, for a product that cannot be ordered now. It is the
 * shop's own back-in-stock alert (the product page's "Notify me"): the same request, the same email.
 * The chat's cards carry no SKU, so the product is looked up by its slug in this market first, as the
 * Add button does.
 */
export function ChatStockAlert({ card, zoneCode }: { card: AssistantCard; zoneCode: string }) {
  const copy = useAssistantCopy();
  const [product, setProduct] = useState<StockAlertProduct | null>(null);
  const [notFound, setNotFound] = useState(false);
  const missing = !card.slug || notFound;

  useEffect(() => {
    let cancelled = false;
    if (!card.slug) return;
    fetchProductBySlug(card.slug, zoneCode)
      .then((found) => {
        if (cancelled) return;
        if (!found?.sku || !found.id) setNotFound(true);
        else
          setProduct({
            id: found.id,
            title: found.title || card.name,
            slug: found.slug,
            sku: found.sku,
            variantId: found.variantId,
          });
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      });
    return () => {
      cancelled = true;
    };
  }, [card.slug, card.name, zoneCode]);

  if (missing) {
    return (
      <p role="status" className="m-0 text-caption opacity-70">
        {copy("stockAlert.noSku")}
      </p>
    );
  }
  // The form shows at once; it can be sent once the product is found (the email typed is kept).
  return <StockAlertForm product={product} name={card.name} />;
}

function StockAlertForm({ product, name }: { product: StockAlertProduct | null; name?: string }) {
  const copy = useAssistantCopy();
  // A signed-in customer's own email is filled in; they can change it.
  const signedInEmail = useAuthStore((state) => state.user?.email ?? "");
  const { email, setEmail, busy, done, error, submit } = useStockAlert(
    product ?? { id: "", title: name ?? "", slug: "" },
    signedInEmail,
  );

  if (done) {
    return (
      <p role="status" data-assistant-stock-alert-done className="m-0 flex items-start gap-2 text-label font-medium text-emerald-800">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="mt-0.5 shrink-0">
          <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {copy("stockAlert.done", { email: email.trim() })}
      </p>
    );
  }
  return (
    <form
      data-assistant-stock-alert
      onSubmit={(event) => void submit(event)}
      className="rounded-2xl border border-black/[0.08] bg-white p-2.5"
      aria-label={copy("stockAlert.title")}
    >
      <p dir="auto" className="m-0 mb-2 px-1 text-caption font-semibold">
        {displayProductName(product?.title ?? name ?? "")}
      </p>
      <div className="flex items-center gap-1.5">
        <input
          type="email"
          required
          autoComplete="email"
          aria-label={copy("stockAlert.emailLabel")}
          placeholder={copy("stockAlert.emailPlaceholder")}
          value={email}
          maxLength={254}
          onChange={(event) => setEmail(event.target.value)}
          className="h-9 min-w-0 flex-1 rounded-full border border-black/15 bg-white px-3.5 text-label outline-none transition focus:border-brand-ink"
        />
        <button
          aria-busy={Boolean(busy) || undefined}
          type="submit"
          disabled={busy || !product}
          className="h-9 shrink-0 cursor-pointer rounded-full bg-brand-strong px-3.5 text-caption font-semibold text-white transition hover:opacity-90 disabled:cursor-default disabled:opacity-60"
        >
          <BusyLabel busy={Boolean(busy)} status={copy("stockAlert.saving")}>{copy("stockAlert.notifyMe")}</BusyLabel>
        </button>
      </div>
      {error ? (
        <p role="alert" className="m-0 mt-2 px-1 text-caption text-red-800">
          {error}
        </p>
      ) : null}
    </form>
  );
}
