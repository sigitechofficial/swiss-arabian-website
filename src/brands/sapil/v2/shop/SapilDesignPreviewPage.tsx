import { notFound } from "next/navigation";
import { loadCatalogDocument } from "@/lib/seo/catalogPage";
import type { DesignPreviewShopPage } from "@/lib/site/noDesignPreview";
import { SapilProductsListing, SapilProductRoute } from "../../pages/catalog/SapilListings";
import { SapilCartRoute, SapilCheckoutRoute } from "../../pages/checkout/SapilBagRoutes";
import { SapilCollectionsRoute } from "../../pages/content/SapilCollectionsRoute";

/**
 * /preview/design-2/… (local and dev only, checked by the route): a Sapil v2 shop page whatever the market has
 * chosen under Website → Page designs, on the same data as the live route.
 */
export async function SapilDesignPreviewPage({ page, slug }: { page: DesignPreviewShopPage; slug?: string }) {
  switch (page) {
    case "collections":
      return <SapilCollectionsRoute design={2} />;
    case "products":
      return <SapilProductsListing page={1} design={2} />;
    case "product": {
      if (!slug) notFound();
      const { product, missing, zoneCode } = await loadCatalogDocument("product", slug);
      if (missing) notFound();
      return <SapilProductRoute product={product} serverZoneCode={zoneCode} slug={slug} design={2} />;
    }
    case "bag":
      return <SapilCartRoute design={2} />;
    case "checkout":
      return <SapilCheckoutRoute design={2} />;
  }
}
