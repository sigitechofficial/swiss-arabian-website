"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { pageContainer } from "@/styles/siteChrome";
import {
  moreDetailsBlock,
  moreDetailsHeading,
  moreDetailsImage,
  moreDetailsImages,
  moreDetailsItems,
  moreDetailsLink,
  moreDetailsList,
  moreDetailsRow,
  moreDetailsTerm,
  moreDetailsValue,
} from "@/styles/pdpChrome";
import type { StorefrontMetafield } from "../../types/storefrontMetafields";
import { ProductMoreDetails, type MoreDetailsClasses } from "./ProductMoreDetails";
import { useShopMoreDetailsWords } from "./useShopMoreDetailsWords";

/** Swiss Arabian's look for "More details" on a collection page; the product page sets its own rows. */
export const SHOP_MORE_DETAILS_CLASSES: MoreDetailsClasses = {
  list: moreDetailsList,
  row: moreDetailsRow,
  term: moreDetailsTerm,
  value: moreDetailsValue,
  link: moreDetailsLink,
  images: moreDetailsImages,
  image: moreDetailsImage,
  items: moreDetailsItems,
};

/**
 * "More details" on a Swiss Arabian collection page, under the collection's description. No
 * fields: nothing is drawn (no heading, no space).
 */
export function ShopCollectionMoreDetails({ fields }: { fields: readonly StorefrontMetafield[] }) {
  const t = useShopCopy();
  const words = useShopMoreDetailsWords();
  if (!fields.length) return null;
  return (
    <section className={pageContainer} aria-labelledby="collection-more-details">
      <div className={moreDetailsBlock}>
        <ProductMoreDetails
          fields={fields}
          words={words}
          classes={SHOP_MORE_DETAILS_CLASSES}
          heading={
            <h2 className={moreDetailsHeading} id="collection-more-details">
              {t("moreDetails.title")}
            </h2>
          }
        />
      </div>
    </section>
  );
}
