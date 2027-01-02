import { fetchCollectionBySlug } from "@/features/catalog/api/catalog.service";
import { pageDesign } from "@/lib/site/pageDesigns";
import { collectionDesign, productDesign } from "./pageTemplates";
import { resolveServerCatalogMarket } from "@/lib/seo/catalogPage";
import { CollectionV2View, CollectionV2ViewFromUrl, SocietyV2View, SocietyV2ViewFromUrl } from "../../v2/collection/CollectionV2Views";
import { SOCIETY_COLLECTION_SLUG, SOCIETY_PRODUCTS, SOCIETY_SET_SLUG } from "../../v2/collection/societyData";
import { loadV2Products } from "../../v2/shared/loadV2Products";
import { ProductsV2View, ProductsV2ViewFromUrl } from "../../v2/shop/ProductsV2View";
import { ProductV2Page } from "../../v2/shop/ProductV2Page";
import type { ComponentProps } from "react";
import {
  CategoryListing,
  CollectionListing,
  ProductsListing,
} from "@/features/catalog/routes/listingRoutes";
import { CatalogCopy } from "../../components/catalog/CatalogCopy";
import { SapilCollectionSeoText } from "../../components/catalog/SapilCollectionSeoText";
import { SapilSeoFaqSection } from "../../components/content/SapilSeoFaqSection";
import { SapilProductPage } from "./SapilProductPage";
import { SapilSearchPage } from "./SapilSearchPage";
import {
  SapilCategoryView,
  SapilCategoryViewFromUrl,
  SapilCollectionView,
  SapilCollectionViewFromUrl,
  SapilShopView,
  SapilShopViewFromUrl,
} from "./SapilListingViews";

/**
 * Sapil's catalog routes (brand UI contract): the shared route components
 * (server data loading, redirects, JSON-LD, prerendering) with Sapil's client
 * views, inside Sapil's wording for the route's language.
 * `/products?under=<tier>` is the price edit (see docs/sapil/pages/catalog.md).
 */
export async function SapilProductsListing({ page, design }: { page: number; design?: number }) {
  // Website → Page designs → Products → Design 2 (Sapil v2, owner 2026-12-30): the same listing in the v2 pattern.
  const v2 = (design ?? (await pageDesign("products"))) === 2;
  return (
    <CatalogCopy>
      <ProductsListing
        page={page}
        view={v2 ? { View: ProductsV2View, FromUrl: ProductsV2ViewFromUrl } : { View: SapilShopView, FromUrl: SapilShopViewFromUrl }}
      />
    </CatalogCopy>
  );
}

export async function SapilCollectionListing({ slug, page }: { slug: string; page: number }) {
  return (
    <CatalogCopy>
      <CollectionListing slug={slug} page={page} view={await collectionView(slug, page)} />
    </CatalogCopy>
  );
}

/** /preview/design-2/collections/[slug] (local and dev only): the v2 collection page whatever the market has chosen. */
export async function SapilDesignPreviewCollection({ slug }: { slug: string }) {
  return (
    <CatalogCopy>
      <CollectionListing slug={slug} page={1} view={await collectionView(slug, 1, 2)} />
    </CatalogCopy>
  );
}

const DESIGN1_COLLECTION = {
  View: SapilCollectionView,
  FromUrl: SapilCollectionViewFromUrl,
  SeoText: SapilCollectionSeoText,
  SeoFaq: SapilSeoFaqSection,
};

/**
 * The collection's own page design (admin → collection → Theme template, as Shopify's; owner 2027-01-02), null
 * when it follows the market's. The same cached request the page makes for the collection itself.
 */
async function collectionTemplate(slug: string): Promise<string | null> {
  const market = await resolveServerCatalogMarket();
  const collection = await fetchCollectionBySlug(slug, market.zoneCode || null, market);
  return collection?.pageTemplate ?? null;
}

/**
 * The collection page's views. The collection's own Theme template leads; "Default" follows Website → Page
 * designs → Collection for the market. Design 2 (Sapil v2, owner 2026-12-30) draws the first page in the v2
 * design: The Scent Society exactly as designed (its template, or the market's Design 2 on that collection),
 * every other collection in the v2 story; later pages (/p/2…) and Design 1 keep the listing. Everything else the
 * route does (data, redirects, 404, structured data, FAQ, SEO text) is the same for all.
 */
async function collectionView(slug: string, page: number, design?: number) {
  const template = design ? null : await collectionTemplate(slug);
  const chosen = collectionDesign({
    template,
    marketDesign: design ?? (template ? 0 : await pageDesign("collection")),
    isSociety: slug === SOCIETY_COLLECTION_SLUG,
  });
  if (page !== 1 || chosen === 1) return DESIGN1_COLLECTION;
  // The v2 page's fixed layers sit under what follows the story (FAQ, SEO text): those keep their own look.
  const after = { SeoText: V2SeoText, SeoFaq: V2SeoFaq };
  if (chosen === 2) return { View: CollectionV2View, FromUrl: CollectionV2ViewFromUrl, ...after };
  // The Scent Society shows all eight of the series and the set, from the catalogue of this market.
  const market = await resolveServerCatalogMarket();
  const products = await loadV2Products(market.zoneCode || null, [...SOCIETY_PRODUCTS.map((p) => p.slug), SOCIETY_SET_SLUG]);
  return {
    View: (props: ComponentProps<typeof SapilCollectionView>) => <SocietyV2View {...props} products={products} />,
    FromUrl: (props: ComponentProps<typeof SapilCollectionViewFromUrl>) => <SocietyV2ViewFromUrl {...props} products={products} />,
    ...after,
  };
}

/** The collection's SEO text and questions after a v2 page's story: their own look, above its fixed layers. */
function V2SeoText(props: ComponentProps<typeof SapilCollectionSeoText>) {
  return (
    <div className="sv2-after">
      <SapilCollectionSeoText {...props} />
    </div>
  );
}

async function V2SeoFaq(props: ComponentProps<typeof SapilSeoFaqSection>) {
  return (
    <div className="sv2-after">
      <SapilSeoFaqSection {...props} />
    </div>
  );
}

export async function SapilCategoryListing({ slug, page }: { slug: string; page: number }) {
  return (
    <CatalogCopy>
      <CategoryListing slug={slug} page={page} view={{ View: SapilCategoryView, FromUrl: SapilCategoryViewFromUrl }} />
    </CatalogCopy>
  );
}

/** `/products/[handle]` (the route keeps metadata, Open Graph and JSON-LD). */
export async function SapilProductRoute({ design, ...props }: ComponentProps<typeof SapilProductPage> & { design?: number }) {
  // The product's own page design leads (admin → product → Page design, as Shopify's theme template); "Default"
  // follows Website → Page designs → Product → Design 2 (Sapil v2, owner 2026-12-30): the same logic, v2 pattern.
  const own = props.product?.pageTemplate;
  const v2 = (design ?? productDesign(own, own ? 0 : await pageDesign("product"))) === 2;
  return <CatalogCopy>{v2 ? <ProductV2Page {...props} /> : <SapilProductPage {...props} />}</CatalogCopy>;
}

/** `/search?q=`. */
export function SapilSearchRoute(props: ComponentProps<typeof SapilSearchPage>) {
  return (
    <CatalogCopy>
      <SapilSearchPage {...props} />
    </CatalogCopy>
  );
}
