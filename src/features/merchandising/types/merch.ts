export type StorefrontHomepageContextView = {
  zoneId: string | null;
  zoneCode: string | null;
  salesChannelCode: string | null;
  languageCode: string | null;
  currencyCode: string | null;
  legalEntityCode: string | null;
};

export type StorefrontProductCard = {
  productId: string;
  scentGroupCode?: string | null;
  /** The bottle's type and size ("EDP - 75ML") and who it is for. Older backends omit them. */
  formatLabel?: string | null;
  targetGender?: "MEN" | "WOMEN" | "UNISEX" | null;
  variantId: string | null;
  sku: string | null;
  slug: string | null;
  name: string;
  shortDescription: string | null;
  image: string | null;
  images: Array<{
    url: string;
    altText: string | null;
    sortOrder: number | null;
    mediaType: string | null;
  }> | null;
  priceSummary: Record<string, unknown> | null;
  inventorySummary: Record<string, unknown> | null;
  isVisible: boolean;
  isSellable: boolean;
  sellabilityStatus: string | null;
  blockReasons: string[];
  badges: string[] | null;
  tags?: string[] | null;
  /** Star average and number of reviews; null without reviews. */
  rating?: { average: number; count: number } | null;
};

export type StorefrontMerchandisingDetailView = {
  context: StorefrontHomepageContextView;
  /** Null for a product rail this market has not set up (an empty rail, not "not found"). */
  item: {
    id: string;
    code: string;
    slug: string | null;
    name: string;
    description: string | null;
    sortOrder: number;
    productCount: number | null;
    image: string | null;
    imageAlt: string | null;
  } | null;
  products: StorefrontProductCard[];
};

export type ShopableVideoPriceSummary = {
  price: string | null;
  currencyCode: string | null;
  hasValidPrice: boolean;
};

export type ShopableVideoSlide = {
  productId: string;
  variantId: string | null;
  sku: string | null;
  slug: string | null;
  name: string;
  image: string | null;
  video: { url: string; name: string | null } | null;
  priceSummary: ShopableVideoPriceSummary | null;
  isSellable: boolean;
  isVisible: boolean;
  sortOrder: number | null;
};

export type ShopableVideoView = {
  context: StorefrontHomepageContextView;
  available: boolean;
  sectionTitle: string | null;
  collection: {
    id: string;
    code: string;
    slug: string | null;
    name: string;
  } | null;
  slides: ShopableVideoSlide[];
  metadata?: {
    generatedAt?: string;
    slideCount?: number;
  };
};

export type FragranceNoteTile = {
  code: string;
  name: string;
  imageUrl: string | null;
  sortOrder: number | null;
  fragranceFamily: string;
};

export type FragranceNotesView = {
  context: StorefrontHomepageContextView;
  available: boolean;
  sectionTitle: string | null;
  collection: {
    id: string;
    code: string;
    slug: string | null;
    name: string;
  } | null;
  tiles: FragranceNoteTile[];
  metadata?: {
    generatedAt?: string;
    tileCount?: number;
  };
};

/** Where a "Don't miss this" card comes from (QA-70); sent on analytics and kept on the bag line. */
export type RailSource = "pinned" | "together" | "addon";

/** The page asking for the rail: the admin switches each on or off per market. */
export type BagAddOnsPlacement = "bag" | "checkout";

/** `GET /storefront/bag-add-ons`: the bag and checkout rail for the current bag. */
export type BagAddOnsView = {
  context: {
    zoneId: string | null;
    zoneCode: string | null;
    languageCode: string | null;
    currencyCode: string | null;
  };
  available: boolean;
  products: Array<StorefrontProductCard & { railSource: RailSource }>;
  /** The market's own rows under the rail, titled in the page's language. Older backends omit it. */
  sections?: Array<{
    id: string;
    title: string;
    products: Array<StorefrontProductCard & { railSource: RailSource }>;
  }>;
  addOnPriceCeiling: string | null;
};
