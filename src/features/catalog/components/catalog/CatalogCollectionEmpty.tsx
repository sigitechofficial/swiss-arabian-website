"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { pageContainer } from "@/styles/siteChrome";
import { emptyCta, emptyEyebrow, emptyState, emptyText, emptyTitle } from "../../catalogChrome";
import { PackageOpen } from "lucide-react";
import { StateIcon } from "@/components/ui/StateIcon";

export function CatalogCollectionEmpty() {
  const copy = useShopCopy();
  return (
    <div className={pageContainer}>
      <div className={emptyState} role="status">
        <StateIcon icon={PackageOpen} />
        <p className={emptyEyebrow}>{copy("checkout.pay.comingSoon")}</p>
        <h3 className={emptyTitle}>{copy("empty")}</h3>
        <p className={emptyText}>
          {copy("catalog.collectionEmpty")}
        </p>
        <LocaleLink className={emptyCta} href="/products">
          {copy("browseAll")}
        </LocaleLink>
      </div>
    </div>
  );
}
