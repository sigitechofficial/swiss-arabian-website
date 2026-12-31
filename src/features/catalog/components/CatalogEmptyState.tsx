"use client";

import { stateTitleSize } from "@/styles/shopChrome";
import { PackageSearch, type LucideIcon } from "lucide-react";
import { StateIcon } from "@/components/ui/StateIcon";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

type CatalogEmptyStateProps = {
  title?: string;
  description?: string;
  /** The home link's wording (pages in another language pass theirs). */
  backLabel?: string;
  /** The icon over the message: one that fits the page (a heart for the wishlist…). */
  icon?: LucideIcon;
};

export function CatalogEmptyState({
  title: titleProp,
  description: descriptionProp,
  backLabel: backLabelProp,
  icon = PackageSearch,
}: CatalogEmptyStateProps) {
  const t = useShopCopy();
  const title = titleProp ?? t("catalog.emptyState.title");
  const description = descriptionProp ?? t("catalog.emptyState.description");
  const backLabel = backLabelProp ?? t("catalog.emptyState.back");
  return (
    <div
      className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center"
      role="status"
    >
      <StateIcon icon={icon} />
      <h2 className={`font-sans ${stateTitleSize} font-medium tracking-[-0.01em] text-sa-primary`}>
        {title}
      </h2>
      <p className="mt-2 max-w-sm text-body-sm leading-relaxed text-sa-muted">
        {description}
      </p>
      <LocaleLink
        href="/"
        className="mt-6 inline-flex h-[42px] cursor-pointer items-center justify-center bg-terra px-8 text-caption font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#a25e48]"
      >
        {backLabel}
      </LocaleLink>
    </div>
  );
}
