import type { components } from "@/types/storeApi.generated";

/**
 * The shop answer's typed metafield list (`metafields`, plan 11.3, UAE-G1145): only active fields
 * the admin lets the website read, with a value in this market, in the definition's order. Product,
 * collection and category detail answers carry it; older backends leave it out.
 *
 * The generated `StorefrontMetafieldDto` (storeApi.generated.d.ts) describes the same object, but
 * OpenAPI gives `display` as one flat object with every field optional; the union below is its
 * precise form, and `readStorefrontMetafields` checks every item against it at runtime. The field
 * types come from the generated answer, so a new type in the backend shows up here.
 */
export type StorefrontMetafieldType =
  components["schemas"]["StorefrontMetafieldDto"]["type"];

/** The value ready to show; the website formats numbers, dates and yes/no in the shopper's language. */
export type StorefrontMetafieldDisplay =
  /** Text, or a choice's label in the shopper's language. */
  | { kind: "text"; text: string }
  /** Integer, decimal or weight (`unit` g/kg/oz/lb for a weight, else null). */
  | { kind: "number"; value: number; unit: string | null }
  | { kind: "boolean"; value: boolean }
  /** ISO date (`withTime` false: a calendar day) or date and time. */
  | { kind: "date"; value: string; withTime: boolean }
  | { kind: "url"; url: string }
  | {
      kind: "file";
      url: string;
      alt: string | null;
      width: number | null;
      height: number | null;
      mimeType: string | null;
    }
  /** A record the shopper can see in this market. */
  | { kind: "reference"; ownerType: "PRODUCT" | "COLLECTION"; title: string; handle: string }
  | { kind: "list"; items: StorefrontMetafieldDisplay[] };

export type StorefrontMetafield = {
  key: string;
  type: StorefrontMetafieldType;
  isList: boolean;
  /** Field name in the shopper's language, else the brand default, else English. */
  label: string;
  /** The definition's group (fragrance, wear, format, media, …) or null. */
  group: string | null;
  display: StorefrontMetafieldDisplay;
};

/** The record types whose pages draw a "More details" block. */
export type MetafieldPageOwner = "PRODUCT" | "COLLECTION";
