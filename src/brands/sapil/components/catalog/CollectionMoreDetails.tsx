"use client";

import { ProductMoreDetails } from "@/features/catalog/components/moreDetails/ProductMoreDetails";
import type { StorefrontMetafield } from "@/features/catalog/types/storefrontMetafields";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SAPIL_MORE_DETAILS_CLASSES, useSapilMoreDetailsWords } from "../product-page/moreDetails";

/**
 * "More details" on a Sapil collection page, under the hero's story: the product page's details
 * card. No fields: nothing is drawn (no heading, no space).
 */
export function CollectionMoreDetails({ fields }: { fields: readonly StorefrontMetafield[] }) {
  const t = useSapilCopy();
  const words = useSapilMoreDetailsWords();
  if (!fields.length) return null;
  return (
    <section aria-labelledby="collection-more-details" className="max-w-[720px] mt-[8px] mb-[24px]">
      <ProductMoreDetails
        fields={fields}
        words={words}
        classes={SAPIL_MORE_DETAILS_CLASSES}
        heading={
          <h2
            id="collection-more-details"
            className="m-0 text-[12px] font-[700] tracking-[.08em] uppercase text-sapil-ink-2"
          >
            {t("product.moreDetails")}
          </h2>
        }
      />
    </section>
  );
}
