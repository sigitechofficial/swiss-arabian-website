import type { ComponentProps } from "react";
import { pageDesign } from "@/lib/site/pageDesigns";
import { CollectionsV2Page } from "../../v2/shop/CollectionsV2Page";
import { SapilCollectionsPage } from "./SapilCollectionsPage";

/**
 * Sapil's collections list (`CollectionsPageView`): Website → Page designs → Collections. Design 1 is the pastel
 * card grid (default); Design 2 the v2 pattern (owner 2026-12-30). Both read the same list (`useCollectionsList`).
 */
export async function SapilCollectionsRoute({ design, ...props }: ComponentProps<typeof SapilCollectionsPage> & { design?: number }) {
  if ((design ?? (await pageDesign("collections"))) === 2) return <CollectionsV2Page {...props} />;
  return <SapilCollectionsPage {...props} />;
}
