/**
 * Sapil v2 landing page ("Sapil UAE | Fragrances for every mood, every moment", owner 2026-12-30):
 * the design's fixed choices, copied from the design file. Products are named by our catalogue
 * slug; their names, prices and stock come from the catalogue at request time (homeV2Products.ts).
 * Pictures are the design's own files under /assets/sapil-v2/. Wording is in messages/<lang>/homeV2.json.
 */

import { v2Var } from "../shared/v2Tokens";

export const V2_ASSETS = "/assets/sapil-v2";

/**
 * The design's product list, in its order (its pictures are numbered by this index:
 * u/c<NN>.webp cut-out, u/p<NN>-ls.webp campaign, u/p<NN>-box.webp box).
 * `ratio`: the bottle's height against the tallest one, so bottles stand at their true sizes.
 */
export const V2_PRODUCTS: ReadonlyArray<{ slug: string; ratio: number }> = [
  { slug: "musk-to-dawn", ratio: 0.826 },
  { slug: "the-amber-effect", ratio: 0.834 },
  { slug: "bleu-vetiver", ratio: 0.826 },
  { slug: "very-vanilla", ratio: 0.83 },
  { slug: "solid-legacy", ratio: 0.989 },
  { slug: "chichi-fantasy", ratio: 0.994 },
  { slug: "berry-crush", ratio: 0.826 },
  { slug: "ma-cherie-cherry", ratio: 0.828 },
  { slug: "strawberry-daiquiri", ratio: 0.825 },
  { slug: "pina-colada", ratio: 0.826 },
  { slug: "sarab-sheer", ratio: 0.996 },
  { slug: "sarab-glow", ratio: 0.996 },
  { slug: "sarab-gloss", ratio: 0.991 },
  { slug: "ember-blaze", ratio: 0.989 },
  { slug: "inferno-rush", ratio: 0.989 },
  { slug: "fiery-passion", ratio: 0.989 },
  { slug: "eternal-potion", ratio: 0.994 },
  { slug: "mystic-elixir", ratio: 0.994 },
  { slug: "carnal-essence", ratio: 0.996 },
  { slug: "ombre-turquoise", ratio: 0.946 },
  { slug: "ombre-smoky-quartz", ratio: 0.946 },
  { slug: "ombre-flame-aura", ratio: 0.946 },
  { slug: "royale-oud", ratio: 0.961 },
  { slug: "royale-flair", ratio: 0.959 },
  { slug: "royale-charm", ratio: 0.959 },
  { slug: "elixir-intense", ratio: 0.912 },
  { slug: "elixir-fusion", ratio: 0.912 },
  { slug: "elixir-of-dubai", ratio: 0.914 },
  { slug: "yummy-pistachio-oud", ratio: 0.985 },
  { slug: "cheeky-cherry-oud", ratio: 0.989 },
  { slug: "naughty-vanilla-oud", ratio: 0.989 },
  { slug: "solid", ratio: 0.991 },
  { slug: "solid-black", ratio: 0.991 },
  { slug: "solid-oud", ratio: 0.979 },
  { slug: "intense-him", ratio: 0.961 },
  { slug: "intense-noir", ratio: 0.963 },
  { slug: "bound-him", ratio: 0.95 },
  { slug: "rave-him", ratio: 1 },
  { slug: "nice-feeling-black", ratio: 0.961 },
  { slug: "disclosure-white", ratio: 0.935 },
  { slug: "chichi", ratio: 0.974 },
  { slug: "intense-her", ratio: 0.959 },
  { slug: "bound-her", ratio: 0.948 },
  { slug: "rave-her", ratio: 1 },
  { slug: "nancy-pink", ratio: 1 },
  { slug: "promise", ratio: 1 },
];

/** The Scent Society four-piece set, sold as one product. */
export const V2_SET_SLUG = "scent-society-pack";

const pad = (i: number) => String(i).padStart(2, "0");
export const cutout = (i: number) => `${V2_ASSETS}/u/c${pad(i)}.webp`;
export const boxShot = (i: number) => `${V2_ASSETS}/u/p${pad(i)}-box.webp`;
export const campaign = (i: number) => `${V2_ASSETS}/u/p${pad(i)}-ls.webp`;
/** The design products that have a lifestyle photo (public/assets/sapil-v2/u/pNN-ls.webp). */
export const HAS_CAMPAIGN: ReadonlySet<number> = new Set([0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 23, 26, 31, 34, 35, 37, 38, 40, 41, 44]);
export const pad2 = pad;

/** Hero shelves: top shelf, bottom shelf. */
export const HERO_SHELVES: readonly [readonly number[], readonly number[]] = [
  [0, 10, 2, 24],
  [5, 13, 27, 4],
];

/** Story chips: picture and tint. */
export const STORY_CHIPS = [
  { i: 0, tint: v2Var("story-chips-p0-tint") },
  { i: 2, tint: v2Var("story-chips-p2-tint") },
  { i: 11, tint: v2Var("story-chips-p11-tint") },
] as const;

/** "Every version of you": the campaign photos, in the design's staggered order. */
export const FACES: ReadonlyArray<{ i: number; cls: string }> = [
  { i: 0, cls: "f1" },
  { i: 1, cls: "f2" },
  { i: 2, cls: "f3" },
  { i: 4, cls: "f4" },
  { i: 5, cls: "f5" },
];

/** New launches: product, background colour; family, tagline, notes and big word are in messages (launch.<i>.*). */
export const LAUNCHES: ReadonlyArray<{ i: number; bg: string; notes: boolean }> = [
  { i: 0, bg: v2Var("launches-p0-bg"), notes: true },
  { i: 1, bg: v2Var("launches-p1-bg"), notes: true },
  { i: 2, bg: v2Var("launches-p2-bg"), notes: true },
  { i: 3, bg: v2Var("launches-p3-bg"), notes: true },
  { i: 4, bg: v2Var("launches-p4-bg"), notes: false },
  { i: 5, bg: v2Var("launches-p5-bg"), notes: false },
];

/** The Scent Society chapters: product, ingredient photo key, background. */
export const SOCIETY: ReadonlyArray<{ i: number; key: string; bg: string }> = [
  { i: 0, key: "musk", bg: v2Var("society-musk-bg") },
  { i: 1, key: "amber", bg: v2Var("society-amber-bg") },
  { i: 2, key: "bleu", bg: v2Var("society-bleu-bg") },
  { i: 3, key: "vanilla", bg: v2Var("society-vanilla-bg") },
];
export const SOCIETY_STAGES = ["ing", "ih", "ib"] as const;
/** The eight bottles on the set's closing screen. */
export const SOCIETY_EIGHT = [0, 1, 2, 3, 6, 7, 9, 8] as const;

/**
 * Collections: name key, its bottles, the product whose campaign photo shows (-1: a bottle instead),
 * panel colour, and where "shop" goes (our collection page, or a search when we have none).
 */
export const WORLDS: ReadonlyArray<{ key: string; items: readonly number[]; photo: number; bg: string; href: string }> = [
  { key: "zeyn", items: [15, 14, 13], photo: 15, bg: v2Var("worlds-zeyn-bg"), href: "/collections/zeyn" },
  { key: "alchemy", items: [18, 17, 16], photo: 18, bg: v2Var("worlds-alchemy-bg"), href: "/collections/alchemy" },
  { key: "sarab", items: [10, 11, 12], photo: 11, bg: v2Var("worlds-sarab-bg"), href: "/collections/sarab" },
  { key: "royale", items: [22, 24, 23], photo: 23, bg: v2Var("worlds-royale-bg"), href: "/collections/royale" },
  { key: "ombre", items: [19, 20, 21], photo: 21, bg: v2Var("worlds-ombre-bg"), href: "/collections/ombre" },
  { key: "elixir", items: [26, 25, 27], photo: 26, bg: v2Var("worlds-elixir-bg"), href: "/collections/elixir" },
  { key: "oudelicious", items: [28, 29, 30], photo: -1, bg: v2Var("worlds-oudelicious-bg"), href: "/collections/oudelicious" },
  { key: "intense", items: [34, 35, 41], photo: 34, bg: v2Var("worlds-intense-bg"), href: "/search?q=Intense" },
  { key: "solid", items: [31, 32, 33, 4], photo: 31, bg: v2Var("worlds-solid-bg"), href: "/search?q=Solid" },
  { key: "raveBound", items: [37, 43, 36, 42], photo: 37, bg: v2Var("worlds-rave-bound-bg"), href: "/search?q=Rave" },
];

/**
 * Shop by notes: name key, tab picture, background, the design's bottles, and "see all" (our catalogue's
 * fragrance family, or every product when we have no such family).
 */
export const NOTES: ReadonlyArray<{ key: string; pic: string; bg: string; items: readonly number[]; href: string }> = [
  { key: "floral", pic: "ih-vanilla", bg: v2Var("notes-floral-bg"), items: [0, 3, 42, 12, 11, 6, 44, 28, 25, 41, 10, 23, 9, 43, 7, 40, 8, 45, 13], href: "/products?fragranceFamily=floral" },
  { key: "fruity", pic: "ing-berry", bg: v2Var("notes-fruity-bg"), items: [42, 6, 29, 10, 23, 43, 15, 24, 7, 14, 8, 16], href: "/products?fragranceFamily=fruity" },
  { key: "gourmand", pic: "ing-vanilla", bg: v2Var("notes-gourmand-bg"), items: [3, 30, 27, 6, 26, 28, 9, 24, 8], href: "/products?fragranceFamily=gourmand" },
  { key: "woody", pic: "ib-bleu", bg: v2Var("notes-woody-bg"), items: [0, 1, 2, 27, 33, 19, 32, 21, 39, 14, 18, 16], href: "/products?fragranceFamily=woody" },
  { key: "oriental", pic: "ib-amber", bg: v2Var("notes-oriental-bg"), items: [36, 11, 28, 25, 33, 19, 29, 21, 15, 13, 17], href: "/products" },
  { key: "spicy", pic: "ing-amber", bg: v2Var("notes-spicy-bg"), items: [1, 22, 36, 37, 34], href: "/products" },
  { key: "fresh", pic: "ing-bleu", bg: v2Var("notes-fresh-bg"), items: [2, 12, 31, 37, 44, 26, 23], href: "/products?fragranceFamily=fresh" },
  { key: "aromatic", pic: "ih-amber", bg: v2Var("notes-aromatic-bg"), items: [22, 37, 34, 35, 20, 38, 32, 39, 16], href: "/products" },
];

/** Shop by mood: key (picture u/mood-<key>.webp), colour, the design's bottles. */
export const MOODS: ReadonlyArray<{ key: string; color: string; items: readonly number[] }> = [
  { key: "confident", color: v2Var("moods-confident-color"), items: [12, 22, 31, 34, 35, 41] },
  { key: "playful", color: v2Var("moods-playful-color"), items: [6, 28, 9, 24, 8, 7] },
  { key: "romantic", color: v2Var("moods-romantic-color"), items: [12, 6, 41, 25, 7, 18] },
  { key: "bold", color: v2Var("moods-bold-color"), items: [36, 27, 34, 35, 21, 13] },
  { key: "fresh", color: v2Var("moods-fresh-color"), items: [37, 6, 34, 19, 10, 23] },
  { key: "calm", color: v2Var("moods-calm-color"), items: [12, 11, 31, 28, 26, 10] },
];

/** Best sellers: two rows that scroll sideways. */
export const BEST_SELLERS = [6, 10, 13, 7, 16, 40, 11, 35, 8, 17, 14, 9, 12, 38, 15, 18, 41, 44] as const;

/** Every product the page shows (loaded from the catalogue in one go). */
export function v2ProductIndexes(): number[] {
  return V2_PRODUCTS.map((_, i) => i);
}
