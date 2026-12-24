"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useQuery } from "@tanstack/react-query";
import {
  catalogKeys,
  fetchProducts,
  fetchScentGroup,
} from "../api/catalog.service";
import type { CatalogProduct } from "../constants/catalogProducts";
import { toCatalogProduct } from "../utils/toCatalogProduct";
import { MediaImage } from "@/components/ui/MediaImage";
import { tileGround } from "@/styles/productCard";

/**
 * Other perfumes of the product's fragrance family (UAE-G201 decision): a suggestion, not a
 * choice of this product. The same fragrance in other bottles and sizes is the "Bottles and
 * sizes" row (PdpOtherBottles, UAE-G168), so this row leaves out the product and its own
 * bottles, marks nothing as selected, and says what the list is.
 */
export function PdpScentFamily({
  current,
  familyCode,
  zoneCode,
}: {
  current: CatalogProduct;
  /** A code the backend's fragranceFamily filter knows (the product's own, from the API). */
  familyCode: string | null;
  zoneCode: string;
}) {
  const t = useShopCopy();
  const query = useQuery({
    queryKey: ["pdp-scent-family", zoneCode, familyCode ?? ""],
    queryFn: () =>
      fetchProducts(zoneCode, {
        fragranceFamily: familyCode ?? undefined,
        page: 1,
        limit: 8,
        onlySellable: true,
      }),
    enabled: Boolean(zoneCode && familyCode),
    retry: false,
  });

  // The same query as the "Bottles and sizes" row (shared cache): its bottles are this scent.
  const bottles = useQuery({
    queryKey: catalogKeys.scentGroup(current.id, zoneCode),
    queryFn: () => fetchScentGroup(current.id, zoneCode),
    enabled: Boolean(current.id && zoneCode),
    retry: false,
    staleTime: 60_000,
  });

  // Only products of the same family: other products of a collection are not this
  // product's scents (UAE-G183: gift sets and unrelated perfumes were listed). Other scents only:
  // this one and its bottles and sizes are PdpOtherBottles (UAE-G201, UAE-G859: this looked like a
  // picker of the current scent). A product with no photo is left out, never a blank tile.
  const seen = new Set<string>([
    current.id,
    ...(bottles.data ?? []).map((bottle) => bottle.id),
  ]);
  const items = (query.data?.products ?? [])
    .map((product) => toCatalogProduct(product))
    .filter((product) => {
      if (!product.slug || !product.imageUrl || seen.has(product.id))
        return false;
      seen.add(product.id);
      return true;
    })
    .slice(0, 6);

  if (items.length < 1) return null;
  // Products that share a name (the EDP and the perfume oil of one scent) are told apart by
  // their bottle type and size (C88: two tiles both read "SHAGHAF OUD TONKA").
  const titleKey = (product: CatalogProduct) =>
    product.title.trim().toLowerCase();
  const sharedTitles = new Set(
    items
      .map(titleKey)
      .filter((key, index, keys) => keys.indexOf(key) !== index),
  );

  return (
    <section className="m-0 min-w-0" aria-labelledby="pdp-scents-heading">
      <h2 className="mb-3 text-body font-semibold" id="pdp-scents-heading">
        {t("pdp.sameFamily")}
      </h2>
      <ul className="m-0 flex w-full min-w-0 list-none flex-wrap items-start gap-3 p-0">
        {items.map((product) => {
          return (
            <li className="w-[92px] shrink-0" key={product.id}>
              {/* Pressed at once on tap (QA-35: no sign of life until the next page arrived); the
                  top progress bar then runs until it does. */}
              <LocaleLink
                className="group grid min-w-0 gap-1.5 text-xs leading-snug text-inherit no-underline transition-opacity duration-150 [overflow-wrap:anywhere] active:opacity-60 motion-reduce:transition-none"
                href={`/products/${product.slug}`}
              >
                <span
                  className={`${tileGround} block aspect-square w-full overflow-hidden rounded-lg border border-[#241f1b]/12 bg-white group-active:border-copper`}
                >
                  <MediaImage
                    className="size-full object-contain"
                    src={product.imageUrl!}
                    alt=""
                    width={240}
                    height={240}
                  />
                </span>
                <span>{titleWords(product.title)}</span>
                {sharedTitles.has(titleKey(product)) && product.formatLabel ? (
                  <span className="text-[var(--ink-2)]">
                    {product.formatLabel}
                  </span>
                ) : null}
              </LocaleLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
