/**
 * The shop answer's typed metafield list (`metafields`, plan 11.3, UAE-G1145): only active fields
 * the admin lets the website read, with a value in this market, in the definition's order. Product,
 * collection and category detail answers carry it; older backends leave it out.
 *
 * replace with generated storeApi types when backend feat/g1143-metafield-values lands
 */
export type StorefrontMetafieldType =
  | "SINGLE_LINE_TEXT"
  | "MULTI_LINE_TEXT"
  | "CHOICE"
  | "INTEGER"
  | "DECIMAL"
  | "BOOLEAN"
  | "DATE"
  | "DATE_TIME"
  | "URL"
  | "FILE"
  | "WEIGHT"
  | "PRODUCT_REFERENCE"
  | "COLLECTION_REFERENCE";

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
