"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { bottle } from "@/styles/landingChrome";
import { useQuery } from "@tanstack/react-query";
import { catalogKeys, fetchProducts, fetchScentGroup } from "../api/catalog.service";
import type { CatalogProduct } from "../constants/catalogProducts";
import { toCatalogProduct } from "../utils/toCatalogProduct";
import { MediaImage } from "@/components/ui/MediaImage";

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
  const sameScent = new Set([current.id, ...(bottles.data ?? []).map((bottle) => bottle.id)]);

  const fromFamily = (query.data?.products ?? [])
    .map((product) => toCatalogProduct(product))
    .filter((product) => product.slug);
  // Only products of the same family: other products of a collection are not this
  // product's family (UAE-G183: gift sets and unrelated perfumes were listed).
  const seen = new Set<string>();
  const items = fromFamily
    .filter((product) => {
      if (!product.slug || sameScent.has(product.id) || seen.has(product.id)) return false;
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
      <p className="mb-3 text-[0.95rem]" id="pdp-scents-heading">
        {t("pdp.scentFamily.heading")}
      </p>
      <ul className="m-0 flex w-full min-w-0 list-none flex-wrap items-start gap-3 p-0">
        {items.map((product) => {
          return (
            <li className="w-[92px] shrink-0" key={product.id}>
              <LocaleLink
                className="grid gap-1.5 text-xs leading-snug text-inherit no-underline"
                href={`/products/${product.slug}`}
              >
                {product.imageUrl ? (
                  <MediaImage
                    className="aspect-square w-full rounded-lg border border-[#241f1b]/12 bg-white object-contain"
                    src={product.imageUrl}
                    alt=""
                    width={240}
                    height={240}
                  />
                ) : (
                  <span
                    className={`${bottle} aspect-square w-full rounded-lg border border-[#241f1b]/12 bg-white`}
                    aria-hidden="true"
                  />
                )}
                <span>{product.title}</span>
                {sharedTitles.has(titleKey(product)) && product.formatLabel ? (
                  <span className="text-[var(--ink-2)]">{product.formatLabel}</span>
                ) : null}
              </LocaleLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
