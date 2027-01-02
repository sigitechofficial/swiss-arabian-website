"use client";

import type { ComponentProps } from "react";
import { SapilCollectionView, SapilCollectionViewFromUrl } from "../../pages/catalog/SapilListingViews";
import type { V2Product } from "../home/HomeV2Client";
import type { ProductListResult } from "@/features/catalog/api/catalog.service";
import { CollectionV2Client, STORY_MAX } from "./CollectionV2Client";

import { SocietyV2Client } from "./SocietyV2Client";

/** How many bottles the v2 story draws for this listing (the first eight with a photo), as CollectionV2Client does. */
const storyCount = (listing: ProductListResult | null | undefined) =>
  Math.min(STORY_MAX, (listing?.products ?? []).filter((p) => p.imageUrl).length);

type ViewProps = ComponentProps<typeof SapilCollectionView>;
type FromUrlProps = ComponentProps<typeof SapilCollectionViewFromUrl>;

/**
 * Sapil v2 collection views (Design 2) for the shared collection route, which keeps its data loading,
 * redirects, 404, structured data, FAQ and SEO text. The v2 story comes first; under it the collection's
 * full listing (filters, sort, every product, signature notes, more details, other collections) without
 * the Design 1 hero, so nothing Design 1 shows is lost.
 */
export function CollectionV2View(props: ViewProps) {
  return (
    <CollectionV2Client collection={props.collection} listing={props.initialListing ?? null}>
      <SapilCollectionView {...props} bare storyShows={storyCount(props.initialListing)} />
    </CollectionV2Client>
  );
}

export function CollectionV2ViewFromUrl(props: FromUrlProps) {
  return (
    <CollectionV2Client collection={props.collection} listing={props.initialListing ?? null}>
      <SapilCollectionViewFromUrl {...props} bare storyShows={storyCount(props.initialListing)} />
    </CollectionV2Client>
  );
}

/** The Scent Society (the design drawn exactly), then the same full listing. */
export function SocietyV2View({ products, ...props }: ViewProps & { products: Record<string, V2Product> }) {
  return (
    <SocietyV2Client products={products}>
      <SapilCollectionView {...props} bare />
    </SocietyV2Client>
  );
}

export function SocietyV2ViewFromUrl({ products, ...props }: FromUrlProps & { products: Record<string, V2Product> }) {
  return (
    <SocietyV2Client products={products}>
      <SapilCollectionViewFromUrl {...props} bare />
    </SocietyV2Client>
  );
}
