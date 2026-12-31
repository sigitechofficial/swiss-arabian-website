import { notFound } from "next/navigation";
import { loadCatalogDocument } from "@/lib/seo/catalogPage";
import type { DesignPreviewShopPage } from "@/lib/site/noDesignPreview";
import { SapilProductsListing, SapilProductRoute } from "../../pages/catalog/SapilListings";
import { SapilCartRoute, SapilCheckoutRoute } from "../../pages/checkout/SapilBagRoutes";
import { SapilCollectionsRoute } from "../../pages/content/SapilCollectionsRoute";
import { SapilContactRoute } from "../../pages/content/SapilContactRoute";
import { SapilAccountPage } from "../../pages/account/SapilAccountPages";
import { loadMarketFixedPage } from "@/features/site-pages/marketFixedPage";
import { pickContactPage } from "@/features/site-pages/utils/pickMarketPage";
import { fetchSupportContact } from "@/features/support/api/supportContact.service";
import { getTranslator } from "@/lib/i18n/messages";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { V2AccountFrame } from "./V2AccountFrame";
import { SapilSitePageRoute } from "../../pages/content/SapilSitePageRoute";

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
    case "contact": {
      // The same customer-care details and page text as /contact.
      const { locale, zoneCode } = await resolveRequestCatalogMarket();
      const [{ page }, contact] = await Promise.all([
        loadMarketFixedPage("/contact", pickContactPage),
        zoneCode ? fetchSupportContact(zoneCode, locale).catch(() => null) : null,
      ]);
      return <SapilContactRoute design={2} t={await getTranslator(locale)} locale={locale} zoneCode={zoneCode || null} contact={contact} bodyHtml={page?.bodyHtml} />;
    }
    case "policy":
      if (!slug) notFound();
      return <SapilSitePageRoute kind="POLICY" handle={slug} design={2} />;
    case "account":
      // The account overview (signed in: the route's guard asks first); its links open the account pages.
      return (
        <V2AccountFrame>
          <SapilAccountPage />
        </V2AccountFrame>
      );
  }
}
