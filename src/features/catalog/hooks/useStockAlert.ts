"use client";

import type { StoreSchema } from "@/lib/api/storeApi";
import { type FormEvent, useState } from "react";
import { apiPost } from "@/lib/api/apiClient";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { storefrontContextQuery } from "@/lib/storefront/context";
import { useAuthStore } from "@/stores/useAuthStore";
import type { ProductSummary } from "../types/product";

export type StockAlertProduct = Pick<ProductSummary, "id" | "title" | "slug"> & {
  variantId?: string;
  sku?: string;
};

/**
 * "Email me when it's back": the form state and the request, shared by every
 * brand (each draws its own button and dialog). Saves the email against the
 * product's SKU in the shopper's market (POST /storefront/catalog/stock-alerts).
 */
export function useStockAlert(product: StockAlertProduct, initialEmail = "") {
  const t = useShopCopy();
  // A signed-in shopper's own email is filled in, on every brand's form; they can change it
  // (live test G17: the product page's form was always empty).
  const signedInEmail = useAuthStore((state) => {
    const address = state.user?.email?.trim() ?? "";
    return address.includes("@") ? address : "";
  });
  const [email, setEmail] = useState(initialEmail || signedInEmail);
  // The profile can arrive after the form shows: fill it in then, never over what was typed.
  const [filledFor, setFilledFor] = useState(signedInEmail);
  if (signedInEmail && signedInEmail !== filledFor) {
    setFilledFor(signedInEmail);
    setEmail((current) => current || signedInEmail);
  }
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!product.sku || !product.id) {
      setError(t("stockAlert.noSku"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const query = storefrontContextQuery();
      const body: StoreSchema<"SubscribeStockAlertDto"> = {
        productId: product.id,
        variantId: product.variantId,
        sku: product.sku,
        productName: product.title,
        slug: product.slug,
        email,
      };
      await apiPost(
        `/storefront/catalog/stock-alerts${query ? `?${query}` : ""}`,
        body,
        { skipAuth: true },
      );
      setDone(true);
    } catch {
      setError(t("stockAlert.failed"));
    } finally {
      setBusy(false);
    }
  }

  return { email, setEmail, busy, done, error, submit };
}
