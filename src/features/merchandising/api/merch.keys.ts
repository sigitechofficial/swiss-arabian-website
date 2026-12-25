export const merchKeys = {
  all: ["merchandising"] as const,
  collectionSummaries: (zone?: string | null, currency?: string | null, language?: string | null) =>
    [...merchKeys.all, "collection-summaries", zone ?? "default", currency ?? "default", language ?? "default"] as const,
  bagAddOns: (
    zone: string | null | undefined,
    currency: string | null | undefined,
    language: string | null | undefined,
    productIds: string,
    subtotal: number | null,
    remaining: string | null,
    excluded: string,
    placement: string,
  ) =>
    [
      ...merchKeys.all,
      "bag-add-ons",
      zone ?? "default",
      currency ?? "default",
      language ?? "default",
      productIds,
      subtotal ?? "none",
      remaining ?? "none",
      excluded || "none",
      placement,
    ] as const,
  collection: (slug: string, zone?: string | null, currency?: string | null) =>
    [...merchKeys.all, "collection", slug, zone ?? "default", currency ?? "default"] as const,
  shopableVideo: (
    zone?: string | null,
    currency?: string | null,
    language?: string | null,
    salesChannel?: string | null,
  ) =>
    [
      ...merchKeys.all,
      "shopable-video",
      zone ?? "default",
      currency ?? "default",
      language ?? "default",
      salesChannel ?? "default",
    ] as const,
  fragranceNotes: (
    zone?: string | null,
    currency?: string | null,
    language?: string | null,
    salesChannel?: string | null,
  ) =>
    [
      ...merchKeys.all,
      "fragrance-notes",
      zone ?? "default",
      currency ?? "default",
      language ?? "default",
      salesChannel ?? "default",
    ] as const,
};
