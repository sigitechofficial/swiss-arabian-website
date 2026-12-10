"use client";

import { LandingCollections } from "@/features/home/components/landing/LandingCollections";
import type { CmsLink } from "../../types/cmsHome.types";
import {
  resolveCmsLink,
  resolveSitePath,
  type CmsLinkContext,
} from "../../utils/resolveCmsLink";

export type CmsCollectionShowcaseData = {
  heading?: string | null;
  subtitle?: string | null;
  layoutVariant?: "grid" | "carousel";
  /** NAVIGATION: the main menu's collections, live (same as the built-in homepage). */
  source?: "MANUAL" | "NAVIGATION" | null;
  tiles?: Array<{
    id?: string;
    title?: string;
    supportingText?: string | null;
    ctaLabel?: string | null;
    href?: string | null;
    link?: CmsLink | null;
    desktopImage?: string | null;
    mobileImage?: string | null;
    image?: string | null;
    /** The picture already shows the title (UAE C83). */
    textInImage?: boolean | null;
  }>;
};

type CollectionTile = NonNullable<CmsCollectionShowcaseData["tiles"]>[number];

/**
 * Where a tile leads (UAE-G538): the path typed in the admin, only when it stays on this website
 * (it went out unchecked before, and a bad one hid the typed link); else its link's page in this
 * market (the backend's address, C63). Null when neither: the tile is not shown, never sent to
 * the general collections list.
 */
export function collectionTileHref(
  tile: CollectionTile,
  linkContext?: CmsLinkContext,
): string | null {
  return (
    resolveSitePath(tile.href) || resolveCmsLink(tile.link, linkContext) || null
  );
}

type Props = {
  data: CmsCollectionShowcaseData;
  linkContext?: CmsLinkContext;
};

export function CmsCollectionShowcase({ data, linkContext }: Props) {
  if (data.source === "NAVIGATION") {
    return (
      <LandingCollections
        heading={data.heading}
        subtitle={data.subtitle}
        variant={data.layoutVariant === "carousel" ? "carousel" : "grid"}
      />
    );
  }
  const items = (data.tiles ?? [])
    .filter((tile) => tile.title?.trim())
    .flatMap((tile, index) => {
      const href = collectionTileHref(tile, linkContext);
      if (!href) return [];
      const image =
        tile.desktopImage?.trim() ||
        tile.mobileImage?.trim() ||
        tile.image?.trim() ||
        null;
      return [
        {
          id: tile.id?.trim() || `tile-${index}`,
          href,
          label: tile.title!.trim(),
          ctaLabel: tile.ctaLabel,
          image,
          textInImage: tile.textInImage === true,
        },
      ];
    });

  if (!items.length) return null;

  return (
    <LandingCollections
      heading={data.heading}
      subtitle={data.subtitle}
      items={items}
      variant={data.layoutVariant === "carousel" ? "carousel" : "grid"}
    />
  );
}
