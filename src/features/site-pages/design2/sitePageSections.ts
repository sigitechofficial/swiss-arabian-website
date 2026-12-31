import { z } from "zod";
import { apiGet } from "@/lib/api/apiClient";
import { isNothingThere } from "@/lib/api/apiError";
import type { PageKey } from "@/lib/site/pageDesigns.core";

/**
 * The editable sections of a designed site page (Design 2+): Website → Pages, per language and
 * market, published like the home page (backend `GET /storefront/content/site-pages/:pageKey`).
 * Each section is checked on its own: a malformed one is left out, never shown half-filled.
 */

const text = z.string().trim().min(1);
const optionalText = z.string().trim().nullish().transform((value) => value || null);
/** A CMS link ({ type, url | referenceId | href }), resolved by resolveCmsLink. */
const link = z.object({ type: z.string() }).passthrough();
const item = { id: z.string().min(1) };

const schemas = {
  PAGE_HERO: z.object({
    eyebrow: optionalText,
    title: text,
    intro: optionalText,
    image: text,
    mobileImage: optionalText,
    imageAlt: optionalText,
  }),
  FACT_CARDS: z.object({
    heading: optionalText,
    layout: z.enum(["card", "open"]).catch("card"),
    items: z.array(z.object({ ...item, figure: text, label: text, text: optionalText })).min(1),
  }),
  INFO_CARDS: z.object({
    eyebrow: optionalText,
    heading: optionalText,
    intro: optionalText,
    columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).catch(2),
    layout: z.enum(["cards", "list", "grid", "columns"]).catch("cards"),
    numeral: optionalText,
    items: z
      .array(
        z.object({
          ...item,
          title: text,
          body: text,
          mark: z.enum(["plain", "yes", "no"]).catch("plain"),
          /** A link after the text ("… Track an order"); shown only with its words and an address. */
          linkLabel: optionalText,
          link: link.nullish().catch(null),
        }),
      )
      .min(1),
  }),
  STEPS: z.object({
    eyebrow: optionalText,
    heading: optionalText,
    intro: optionalText,
    items: z.array(z.object({ ...item, title: text, body: optionalText })).min(2),
  }),
  LINK_CARDS: z.object({
    eyebrow: optionalText,
    heading: optionalText,
    intro: optionalText,
    numeral: optionalText,
    style: z.enum(["list", "dark", "grid"]).catch("list"),
    items: z.array(z.object({ ...item, title: text, body: optionalText, linkLabel: optionalText, link })).min(1),
  }),
  CTA_BAND: z.object({
    eyebrow: optionalText,
    heading: text,
    body: optionalText,
    ctaLabel: text,
    link,
    secondaryCtaLabel: optionalText,
    secondaryLink: link.nullish(),
    style: z.enum(["band", "card"]).catch("band"),
    image: optionalText,
    imageAlt: optionalText,
  }),
  WEBSITE_FORM: z.object({ formKey: text, eyebrow: optionalText, heading: optionalText, body: optionalText }),
  PICTURE_PAIR: z.object({
    heading: text,
    body: optionalText,
    items: z
      .array(z.object({ ...item, image: text, imageAlt: optionalText, eyebrow: optionalText, caption: text }))
      .min(2),
  }),
  IMAGE_WITH_TEXT: z.object({
    image: text,
    altText: optionalText,
    eyebrow: optionalText,
    heading: text,
    body: optionalText,
    imagePosition: z.enum(["left", "right"]).catch("left"),
    ctaLabel: optionalText,
    link: link.nullish(),
  }),
  HELP_TOPICS: z.object({
    heading: text,
    items: z
      .array(
        z.object({
          ...item,
          label: text,
          eyebrow: optionalText,
          title: optionalText,
          text,
          ruleKeys: z.array(z.string()).nullish().transform((value) => value ?? []),
          ctaLabel: text,
          link,
          whatsappMessage: optionalText,
        }),
      )
      .min(1),
  }),
  TEXT_BLOCK: z.object({ heading: optionalText, body: text }),
  DELIVERY_ESTIMATOR: z.object({
    methodHeading: text,
    whenHeading: text,
    valueHeading: text,
    resultEyebrow: optionalText,
  }),
  POLICY_TEXT: z.object({
    layout: z.enum(["topics", "groups", "columns", "panel"]).catch("panel"),
    heading: optionalText,
    numeral: optionalText,
    from: z.number().int().positive().nullish().catch(null),
    to: z.number().int().positive().nullish().catch(null),
  }),
  AFTER_SALES_RULES: z.object({
    layout: z.enum(["rows", "checklists"]).catch("rows"),
    numeral: optionalText,
    eyebrow: optionalText,
    heading: optionalText,
    intro: optionalText,
    items: z.array(z.object({ ...item, rule: text, title: optionalText })).min(1),
    yesHeading: optionalText,
    noHeading: optionalText,
  }),
} as const;

export type D2SectionType = keyof typeof schemas;
export type D2Section = {
  [K in D2SectionType]: { id: string; type: K; config: z.infer<(typeof schemas)[K]> };
}[D2SectionType];
export type D2Link = z.infer<typeof link>;

function isD2Type(type: unknown): type is D2SectionType {
  return typeof type === "string" && type in schemas;
}

/** The sections of a backend answer that this design can draw, in order. */
export function parseD2Sections(raw: unknown): D2Section[] {
  const rec = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const data = ("sections" in rec ? rec : (rec.data as Record<string, unknown> | undefined)) ?? {};
  const list = Array.isArray(data.sections) ? data.sections : [];
  const out: D2Section[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const section = entry as Record<string, unknown>;
    if (!isD2Type(section.type)) continue;
    // The storefront sends a section's settings as `data` (the admin as `config`).
    const parsed = schemas[section.type].safeParse(section.data ?? section.config ?? section);
    if (!parsed.success) continue;
    out.push({ id: String(section.id ?? out.length), type: section.type, config: parsed.data } as D2Section);
  }
  return out;
}

/**
 * Sections whose text was filled from the market (`fillContentData`): a card that lost its title,
 * figure or text because the market has no such value is left out whole, never half ("Orders above
 * {freeDeliveryThreshold}" gone, "Free shipping." left as a promise to everyone). So is a section
 * that lost its own required text or too many of its cards. The page's header always stays.
 */
export function withoutEmptiedParts(sections: readonly D2Section[]): D2Section[] {
  return sections.flatMap((section): D2Section[] => {
    if (section.type === "PAGE_HERO") return [section];
    const schema = schemas[section.type];
    const list = "items" in schema.shape ? schema.shape.items : null;
    const config =
      list && "items" in section.config
        ? { ...section.config, items: section.config.items.filter((entry) => list.element.safeParse(entry).success) }
        : section.config;
    return schema.safeParse(config).success ? [{ ...section, config } as D2Section] : [];
  });
}

/** The published sections of a site page for a market and language; none when unpublished. A failed read is thrown. */
export async function fetchD2Sections(input: {
  pageKey: PageKey;
  zoneCode: string;
  languageCode: string;
}): Promise<D2Section[]> {
  const params = new URLSearchParams({ zoneCode: input.zoneCode, languageCode: input.languageCode });
  try {
    const raw = await apiGet<unknown>(
      `/storefront/content/site-pages/${encodeURIComponent(input.pageKey)}?${params.toString()}`,
      { skipAuth: true },
    );
    return parseD2Sections(raw);
  } catch (error) {
    if (isNothingThere(error)) return [];
    throw error;
  }
}
