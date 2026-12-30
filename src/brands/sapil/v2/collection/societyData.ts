/**
 * Sapil v2 · The Scent Society page: the design's fixed choices ("The Scent Society — Sapil",
 * owner 2026-12-30). Each fragrance's room colours (bg, accent, second colour) and our catalogue slug;
 * its words are in messages/<lang>/collectionV2.json (soc_<key>_*), its pictures under SOCIETY_BASE.
 */
import { v2Var } from "../shared/v2Tokens";

export const SOCIETY_BASE = "/assets/sapil-v2/society";
export const SOCIETY_COLLECTION_SLUG = "the-scent-society";
export const SOCIETY_SET_SLUG = "scent-society-pack";

export const SOCIETY_PRODUCTS: ReadonlyArray<{ key: string; slug: string; bg: string; ac: string; c2: string }> = [
  { key: "musk", slug: "musk-to-dawn", bg: v2Var("society-products-musk-bg"), ac: v2Var("society-products-musk-ac"), c2: v2Var("society-products-musk-c2") },
  { key: "amber", slug: "the-amber-effect", bg: v2Var("society-products-amber-bg"), ac: v2Var("society-products-amber-ac"), c2: v2Var("society-products-amber-c2") },
  { key: "bleu", slug: "bleu-vetiver", bg: v2Var("society-products-bleu-bg"), ac: v2Var("society-products-bleu-ac"), c2: v2Var("society-products-bleu-c2") },
  { key: "vanilla", slug: "very-vanilla", bg: v2Var("society-products-vanilla-bg"), ac: v2Var("society-products-vanilla-ac"), c2: v2Var("society-products-vanilla-c2") },
  { key: "berry", slug: "berry-crush", bg: v2Var("society-products-berry-bg"), ac: v2Var("society-products-berry-ac"), c2: v2Var("society-products-berry-c2") },
  { key: "cherry", slug: "ma-cherie-cherry", bg: v2Var("society-products-cherry-bg"), ac: v2Var("society-products-cherry-ac"), c2: v2Var("society-products-cherry-c2") },
  { key: "pina", slug: "pina-colada", bg: v2Var("society-products-pina-bg"), ac: v2Var("society-products-pina-ac"), c2: v2Var("society-products-pina-c2") },
  { key: "straw", slug: "strawberry-daiquiri", bg: v2Var("society-products-straw-bg"), ac: v2Var("society-products-straw-ac"), c2: v2Var("society-products-straw-c2") },
];
