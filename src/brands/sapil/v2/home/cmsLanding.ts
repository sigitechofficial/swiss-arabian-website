import type { CmsSection } from "@/features/cms/types/cmsHome.types";

/**
 * The v2 landing page's content from the market's homepage in the admin (Website → Homepage; owner 2027-01-02:
 * Design 2 changes the layout only, its content comes from the admin). Each reader turns one admin section into
 * what its v2 section draws, or null when the homepage has no such section (the page then shows the design's own
 * content). Only what the admin holds is read: names, links, photos, lines, products.
 */

/** A product as the admin's sections carry it. */
export type CmsBottle = { slug: string; name: string; image: string | null; images: string[] };

/** One collection panel (Collection showcase tile). */
export type CmsWorld = {
  key: string;
  title: string;
  href: string;
  photo: string | null;
  line: string | null;
  count: number | null;
  bottles: CmsBottle[];
};

/** One mood (Mood picker). */
export type CmsMood = {
  key: string;
  name: string;
  line: string;
  bottles: CmsBottle[];
  /** The mood's person (Mood picker → Person photo), when the admin has one. */
  image: string | null;
};

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

function bottleOf(raw: unknown): CmsBottle | null {
  const p = rec(raw);
  const slug = text(p.slug);
  const name = text(p.name);
  if (!slug || !name) return null;
  const images = list(p.images)
    .map((m) => text(rec(m).url))
    .filter(Boolean);
  return { slug, name, image: text(p.image) || images[0] || null, images };
}

function sectionOf(sections: readonly CmsSection[] | null | undefined, type: string): Record<string, unknown> | null {
  const s = (sections ?? []).find((x) => x.type === type);
  return s ? rec(s.data) : null;
}

/** The collection panels: the homepage's Collection showcase tiles. */
export function cmsWorlds(sections: readonly CmsSection[] | null | undefined): { heading: string; worlds: CmsWorld[] } | null {
  const d = sectionOf(sections, "COLLECTION_SHOWCASE");
  if (!d) return null;
  const worlds = list(d.tiles)
    .map((raw, k): CmsWorld | null => {
      const t = rec(raw);
      const title = text(t.title);
      const href = text(t.href);
      if (!title || !href) return null;
      const summary = rec(t.summary);
      const bottles = list(summary.images)
        .map((m) => {
          const x = rec(m);
          const slug = text(x.slug);
          const name = text(x.name);
          const url = text(x.url);
          return slug && name ? { slug, name, image: url || null, images: url ? [url] : [] } : null;
        })
        .filter((b): b is CmsBottle => b !== null)
        .slice(0, 4);
      const count = typeof summary.productCount === "number" ? summary.productCount : null;
      return { key: text(t.id) || `tile-${k}`, title, href, photo: text(t.desktopImage) || null, line: text(t.supportingText) || null, count, bottles };
    })
    .filter((w): w is CmsWorld => w !== null && w.bottles.length > 0);
  return worlds.length ? { heading: text(d.heading), worlds } : null;
}

/** Best sellers: the homepage's Trending products. */
export function cmsTrend(sections: readonly CmsSection[] | null | undefined): { heading: string; bottles: CmsBottle[] } | null {
  const d = sectionOf(sections, "TRENDING_PRODUCTS");
  if (!d) return null;
  const bottles = list(d.products)
    .map(bottleOf)
    .filter((b): b is CmsBottle => b !== null);
  return bottles.length >= 4 ? { heading: text(d.heading), bottles } : null;
}

/** Shop by mood: the homepage's Mood picker. */
export function cmsMoods(sections: readonly CmsSection[] | null | undefined): CmsMood[] | null {
  const d = sectionOf(sections, "MOOD_PICKER");
  if (!d) return null;
  const moods = list(d.moods)
    .map((raw, k): CmsMood | null => {
      const m = rec(raw);
      const name = text(m.name);
      const bottles = list(m.products)
        .map(bottleOf)
        .filter((b): b is CmsBottle => b !== null);
      if (!name || !bottles.length) return null;
      return { key: text(m.id) || `mood-${k}`, name, line: text(m.line), bottles, image: text(m.image) || null };
    })
    .filter((m): m is CmsMood => m !== null);
  return moods.length ? moods : null;
}

/** Every product the sections above show: their prices and stock are loaded with the page's own. */
export function cmsSlugs(sections: readonly CmsSection[] | null | undefined): string[] {
  const out = new Set<string>();
  cmsWorlds(sections)?.worlds.forEach((w) => w.bottles.forEach((b) => out.add(b.slug)));
  cmsTrend(sections)?.bottles.forEach((b) => out.add(b.slug));
  cmsMoods(sections)?.forEach((m) => m.bottles.forEach((b) => out.add(b.slug)));
  return [...out];
}

/** The sections the v2 landing draws after its own, in the admin's order (owner 2027-01-02: as v1 has them). */
export type CmsMoreKind = "reels" | "reviews" | "about" | "plans";

const MORE_TYPES: Readonly<Record<string, CmsMoreKind>> = {
  SHOPABLE_VIDEO_SHOWCASE: "reels",
  TESTIMONIALS: "reviews",
  BRAND_STORY: "about",
  SUBSCRIPTION_PLANS_SHOWCASE: "plans",
};

export type CmsMore = { kind: CmsMoreKind; id: string; data: Record<string, unknown> };

/**
 * Shoppable videos, reviews, the brand story and subscription plans, when the market's homepage has them, in its
 * order; each kind once (the first), since each has one place in the page's section dots.
 */
export function cmsMore(sections: readonly CmsSection[] | null | undefined): CmsMore[] {
  const seen = new Set<CmsMoreKind>();
  return [...(sections ?? [])]
    .sort((a, b) => a.position - b.position)
    .flatMap((s): CmsMore[] => {
      const kind = MORE_TYPES[s.type];
      if (!kind || seen.has(kind)) return [];
      seen.add(kind);
      return [{ kind, id: s.id, data: rec(s.data) }];
    });
}

/** One review of the homepage's Reviews (Testimonials) section. */
export type CmsReview = { id: string; body: string; name: string; product: string | null; slug: string | null; rating: number | null; verified: boolean };

/** The Reviews section's reviews that have words and a name, at most its display limit (6 when unset). */
export function cmsReviews(data: Record<string, unknown>): { heading: string; reviews: CmsReview[] } {
  const limit = typeof data.displayLimit === "number" && data.displayLimit > 0 ? data.displayLimit : 6;
  const reviews = list(data.items)
    .map((raw, k): CmsReview | null => {
      const r = rec(raw);
      const body = text(r.body);
      const name = text(r.reviewerName);
      if (!body || !name) return null;
      const rating = typeof r.rating === "number" && r.rating > 0 ? Math.min(5, r.rating) : null;
      return { id: text(r.id) || `rev-${k}`, body, name, product: text(r.productLabel) || null, slug: text(r.productSlug) || null, rating, verified: r.verifiedBuyer === true };
    })
    .filter((r): r is CmsReview => r !== null)
    .slice(0, limit);
  return { heading: text(data.heading), reviews };
}
