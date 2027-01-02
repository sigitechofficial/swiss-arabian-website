import type { CmsHomeInitial } from "@/features/cms/hooks/usePublishedHome";
import { pageDesign } from "@/lib/site/pageDesigns";
import { SapilHomeV2 } from "../../v2/home/SapilHomeV2";
import { SapilHomePage } from "./SapilHomePage";

/**
 * Sapil's home route (`HomeRouteView`): the design the admin chose for this market under
 * Website → Page designs → Home. Design 1 is today's CMS homepage (default); Design 2 is the
 * v2 landing page (owner 2026-12-30). CMS landing pages (/lp) keep `HomePageView`.
 */
export async function SapilHomeRoute({ initial }: { initial?: CmsHomeInitial | null }) {
  if ((await pageDesign("home")) === 2) return <SapilHomeV2 home={initial} />;
  return <SapilHomePage initial={initial} />;
}

/** /preview/design-2 (local and dev only): the v2 landing page whatever the market has chosen. */
export function SapilDesignPreviewHome() {
  return <SapilHomeV2 />;
}
