"use client";

import { useMemo } from "react";
import { useCollectionsList } from "@/features/collections/hooks/useCollectionsList";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { collectionSlugOf, useV2Collections } from "./useV2Collections";

type Neighbour = { label: string; href: string };

/**
 * The end of a v2 collection page: the previous and next collection. The order is the market's header menu
 * (Website → Navigation, as the v2 header's Collections menu); a collection the menu does not list uses the market's
 * collections list instead. Wraps around at both ends; nothing when there is no other collection.
 */
export function V2CollectionPager({ slug, className = "" }: { slug: string; className?: string }) {
  const t = useSapilCopy();
  const menu = useV2Collections();
  const inMenu = menu.some((l) => collectionSlugOf(l.href) === slug);
  const { collections } = useCollectionsList(null);
  const list: Neighbour[] = useMemo(
    () =>
      inMenu
        ? menu.map((l) => ({ label: l.label, href: l.href }))
        : (collections ?? []).map((c) => ({ label: c.heading || c.name, href: `/collections/${c.slug}` })),
    [inMenu, menu, collections],
  );
  const at = list.findIndex((l) => collectionSlugOf(l.href) === slug);
  if (at < 0 || list.length < 2) return null;
  const prev = list[(at - 1 + list.length) % list.length];
  const next = list[(at + 1) % list.length];
  return (
    <nav className={`v2-pager ${className}`} aria-label={t("shopV2.otherCollections")}>
      <SapilLink href={prev.href} rel="prev" className="pv">
        <span className="pl">{t("shopV2.previousCollection")}</span>
        <span className="pn">{prev.label}</span>
      </SapilLink>
      <SapilLink href="/collections" className="pa">
        {t("shopV2.allCollections")}
      </SapilLink>
      <SapilLink href={next.href} rel="next" className="nx">
        <span className="pl">{t("shopV2.nextCollection")}</span>
        <span className="pn">{next.label}</span>
      </SapilLink>
    </nav>
  );
}
