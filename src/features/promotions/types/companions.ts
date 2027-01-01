import { readFragranceFamilyCodes } from "@/features/catalog/utils/fragranceFamilyCodes";
import { readCardRating, type CardRatingValue } from "@/features/catalog/utils/cardRating";
import type { MessageKey, Translator } from "@/lib/i18n/messages";

export type CompanionProduct = {
  productId: string;
  sku: string;
  slug: string | null;
  title: string;
  image: string | null;
  price: string | null;
  amount: string | null;
  inStock: boolean;
  /** The scent's main notes, named on its card as on every product card. */
  fragranceFamilyCodes?: string[];
  /** Star average and number of reviews; null without reviews. */
  rating?: CardRatingValue | null;
  /** EDP / Extrait and the product tags ("gender:him"): the card's pills, as on product cards. */
  concentration?: "edp" | "extrait" | null;
  tags?: string[];
  /** Who the shop says it is for, when no tag says it. */
  targetGender?: "MEN" | "WOMEN" | "UNISEX" | null;
};

export type CompanionGroup = {
  id: string;
  heading: string;
  seeAllPath: string | null;
  products: CompanionProduct[];
};

export type CompanionCopyName = "addSelected" | "before" | "saving" | "total" | "thisProduct" | "seeAll";

/** The companions block's texts, in the page's language. */
export type CompanionCopy = Record<CompanionCopyName, string>;

export type ProductCompanions = {
  current: CompanionProduct | null;
  groups: CompanionGroup[];
  /** The texts the server sent (an admin's own wording); `companionCopy` words the rest. */
  copy: Partial<CompanionCopy>;
};

const COMPANION_COPY_KEYS: Record<CompanionCopyName, MessageKey> = {
  addSelected: "promo.companions.addSelected",
  before: "promo.companions.before",
  saving: "promo.companions.saving",
  total: "promo.companions.total",
  thisProduct: "promo.companions.thisProduct",
  seeAll: "search.seeAll",
};

/** The server's texts, each missing one in the language of `t`. */
export function companionCopy(server: Partial<CompanionCopy>, t: Translator): CompanionCopy {
  return Object.fromEntries(
    (Object.keys(COMPANION_COPY_KEYS) as CompanionCopyName[]).map((name) => [name, server[name] || t(COMPANION_COPY_KEYS[name])]),
  ) as CompanionCopy;
}

export type CompanionPreview = {
  beforeSavings: string | null;
  promotionSaving: string | null;
  yourTotal: string | null;
  message: string | null;
  readyToAdd: boolean;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readProduct(value: unknown): CompanionProduct | null {
  const row = asRecord(value);
  const productId = asString(row?.productId);
  const sku = asString(row?.sku);
  const title = asString(row?.title);
  if (!row || !productId || !sku || !title) return null;
  return {
    productId,
    sku,
    slug: asString(row.slug),
    title,
    image: asString(row.image),
    price: asString(row.price),
    amount: asString(row.amount),
    inStock: row.inStock === true,
    fragranceFamilyCodes: readFragranceFamilyCodes(row.fragranceFamilyCodes),
    rating: readCardRating(row.rating),
    concentration: row.concentration === "edp" || row.concentration === "extrait" ? row.concentration : null,
    targetGender: row.targetGender === "MEN" || row.targetGender === "WOMEN" || row.targetGender === "UNISEX" ? row.targetGender : null,
    tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 50) : [],
  };
}

export function readProductCompanions(value: unknown): ProductCompanions {
  const row = asRecord(value);
  const copy = asRecord(row?.copy);
  const groups = Array.isArray(row?.groups)
    ? row.groups.flatMap((item) => {
        const group = asRecord(item);
        const heading = asString(group?.heading);
        const products = Array.isArray(group?.products)
          ? group.products.flatMap((product) => {
              const parsed = readProduct(product);
              return parsed ? [parsed] : [];
            })
          : [];
        if (!group || !heading || products.length === 0) return [];
        return [{
          id: asString(group.id) ?? heading,
          heading,
          seeAllPath: asString(group.seeAllPath),
          products,
        }];
      })
    : [];
  return {
    current: readProduct(row?.current),
    groups,
    copy: Object.fromEntries(
      (Object.keys(COMPANION_COPY_KEYS) as CompanionCopyName[]).flatMap((name) => {
        const text = asString(copy?.[name]);
        return text ? [[name, text]] : [];
      }),
    ),
  };
}

export function readCompanionPreview(value: unknown): CompanionPreview {
  const row = asRecord(value);
  return {
    beforeSavings: asString(row?.beforeSavings),
    promotionSaving: asString(row?.promotionSaving),
    yourTotal: asString(row?.yourTotal),
    message: asString(row?.message),
    readyToAdd: row?.readyToAdd === true,
  };
}
