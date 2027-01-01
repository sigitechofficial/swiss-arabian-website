import type { DeliveryFeeRange } from "@/lib/format/deliveryFee";

export type StorefrontMarketCurrency = {
  currencyCode: string;
  displayName: string | null;
  symbol: string | null;
  decimalPlaces: number;
  isDefault: boolean;
};

export type StorefrontMarketLanguage = {
  locale: string;
  languageCode: string;
  displayName: string | null;
  isDefault: boolean;
};

export type StorefrontMarketCatalogContext = {
  zoneId: string;
  zoneCode: string;
  salesChannelId: string | null;
  salesChannelCode: string | null;
  legalEntityCode: string | null;
  languageCode: string | null;
  currencyCode: string | null;
  countryCode: string;
  brandId?: string | null;
  brandCode?: string | null;
};

export type StorefrontMarket = {
  zoneId: string;
  zoneCode: string;
  /**
   * The market's own website (`https://ksa.swissarabian.com`); null when it has
   * none yet. Older backends omit it.
   */
  storefrontUrl?: string | null;
  /**
   * The brand's shared address (`sharedSiteUrl`) serves this market: it has no
   * website of its own. Older backends omit it.
   */
  onSharedAddress?: boolean;
  /** The name shoppers read in English. */
  name: string;
  /** The name typed for other languages, by language code (UAE-G1562). Older backends omit it. */
  nameTranslations?: Record<string, string>;
  /** The country whose name stands in for a missing text; null: a name of its own ("Global"). Older backends omit it. */
  nameCountryCode?: string | null;
  /** Serves many countries, so its own country is nominal (889). Older backends omit it. */
  manyCountries?: boolean;
  countryCode: string;
  defaultCurrencyCode: string | null;
  defaultLocale: string | null;
  defaultLanguageCode: string | null;
  salesChannelId: string | null;
  salesChannelCode: string | null;
  primaryLegalEntityCode: string | null;
  isCatalogReady: boolean;
  currencies: StorefrontMarketCurrency[];
  languages: StorefrontMarketLanguage[];
  /**
   * The market's website languages, default first: the backend's one list, the same as the site
   * answer's `markets[].languages` (UAE-G458). Languages, alternates and the sitemap read only this.
   */
  siteLanguages: string[];
  catalogContext: StorefrontMarketCatalogContext;
  /**
   * The market's IANA time zone as saved in the admin (Market → Basics); dates are shown in it.
   * Null when none is saved; older backends omit it. Never guessed from the country.
   */
  timeZone?: string | null;
  /** Price-edit tiers, e.g. [50, 99, 199]. Older backends omit it. */
  priceEditTiers?: number[] | null;
  /** Delivery promises (free-delivery threshold, standard / express, COD). Older backends omit it. */
  delivery?: StorefrontMarketDelivery | null;
  /**
   * The market's return and exchange windows in days, from its after-sales policy (Admin →
   * After-sales): the values of `{returnWindowDays}` / `{exchangeWindowDays}` (UAE-G1233),
   * `{refundDays}` and `{cancelWindow}` (ST-56). Null
   * when the market takes none; older backends omit it (the sentence is then left out).
   */
  returnWindows?: StorefrontMarketReturnWindows | null;
  /** The pages that show the "Don't miss this" rail or one of the market's own rows (admin Market → Bag & checkout add-ons). Older backends omit it. */
  bagAddOns?: { showOnBag: boolean; showAtCheckout: boolean } | null;
};

export type StorefrontMarketReturnWindows = {
  returnWindowDays: number | null;
  exchangeWindowDays: number | null;
  /** Working days until the bank shows a refund, from when we send it. Older backends omit it. */
  refundDays?: { min: number; max: number } | null;
  /** Minutes in which customers can cancel an order themselves; null: they cannot. Older backends omit it. */
  cancelWindowMinutes?: number | null;
};

/** One delivery method's promise (admin Market → Shipping). Money is a decimal string. */
export type StorefrontMarketDeliveryMethod = {
  methodCode: string;
  methodType: string | null;
  displayName: string | null;
  /** The method's name per language (`{ en, ar, … }`), from the admin. */
  displayNames?: Record<string, string> | null;
  fee: string | null;
  /** Set when the market prices delivery by weight: the fee is within it. Older backends omit it. */
  feeByWeight?: DeliveryFeeRange | null;
  freeDeliveryThreshold: string | null;
  estimatedMinDays: number | null;
  estimatedMaxDays: number | null;
  /**
   * Orders before this time on the market clock leave the same day (admin Market → Shipping);
   * null: none promised. Older backends omit it.
   */
  orderCutoff?: { time: string; weekdays: number[]; timeZone: string } | null;
};

/** Same as `StorefrontMarketDeliveryMethod` (name used by the shell / home code). */
export type StorefrontMarketDeliveryPromise = StorefrontMarketDeliveryMethod;

export type StorefrontMarketDelivery = {
  currencyCode: string | null;
  /**
   * The couriers delivering the market's methods: name, website and tracking address
   * ({trackingNumber} in it; admin Shipping partners). Older backends omit it.
   */
  couriers?: Array<{
    partnerCode: string;
    name: string;
    websiteUrl: string | null;
    trackingUrlTemplate: string | null;
  }> | null;
  /** Days on which no order leaves (admin Settings → Shipping rules); null: none. Older backends omit it. */
  closedDays?: { weekdays: number[]; dates: Array<{ from: string; to: string }>; timeZone: string } | null;
  /**
   * Countries the market delivers to (its delivery methods' lists, admin Market → Shipping); null
   * when a method is not limited to a list. Older backends omit it.
   */
  countryCodes?: string[] | null;
  freeDeliveryThreshold: string | null;
  standard: StorefrontMarketDeliveryMethod | null;
  express: StorefrontMarketDeliveryMethod | null;
  cashOnDelivery: {
    available: boolean;
    minOrderAmount: string | null;
    maxOrderAmount: string | null;
    /** Always null today: the platform has no COD fee. */
    fee: string | null;
  } | null;
};

export type StorefrontMarketListResponse = {
  markets: StorefrontMarket[];
  defaultMarket: StorefrontMarket | null;
  /**
   * The market of the address itself (`ksa.swissarabian.com` → KSA). It decides
   * the market: no cookie or picker overrides it. Null when the address serves
   * no single market. Older backends omit it.
   */
  siteMarketCode?: string | null;
  /** The brand's default market (hreflang x-default). Older backends omit it. */
  brandDefaultMarketCode?: string | null;
  /**
   * The brand's root domain this address sits under (`swissarabian.com`), from
   * the backend address table: where the shopper's market choice is kept for the
   * root domain. Null when under none (local aliases). Older backends omit it.
   */
  brandDomain?: string | null;
  /**
   * The brand's live shared address (`https://swissarabian.com`), where the
   * markets without a website of their own are served (`onSharedAddress`).
   * Null when none; older backends omit it.
   */
  sharedSiteUrl?: string | null;
};
