/**
 * The visual design of an on-site campaign, as built in the admin playground.
 *
 * SHARED FILE: the same file lives in the admin (src/features/website-management/onsite-design/)
 * and the storefront (src/features/onsite/design/). The backend owns the checks
 * (src/modules/onsite/onsite-design.ts). Change all three together.
 *
 * A design is data, never markup: a layout plus typed blocks. Texts are per language: `en`
 * required, any other base language optional, falling back to `en`. This file imports
 * nothing, so it stays identical in both repos: each passes its own right-to-left check.
 */

/** The language every on-site text has. */
const PAGE_LANGUAGE_FALLBACK = "en";

/** "fr-CA" → "fr". */
const baseLanguage = (code: string | null | undefined) =>
  (code ?? "").trim().toLowerCase().split(/[-_]/)[0] ?? "";

/**
 * A text in English (always) and any other language: `{ en, ar?, fr?, … }`
 * keyed by base language code, as the backend stores it.
 */
export type LocalText = { en: string; [language: string]: string | undefined };

export type OnsiteLayoutType = "popup" | "bar" | "slide_in";
export type OnsiteLayoutPosition = "center" | "top" | "bottom" | "bottom_left" | "bottom_right";
export type OnsiteAlign = "left" | "center" | "right";
export type OnsiteAnimation = "none" | "fade" | "slide" | "zoom";
export type OnsiteDevice = "desktop" | "mobile";

export type OnsiteDesignMedia = {
  src: string;
  /** top: above the blocks; left/right: split layout; background: behind the blocks. */
  position: "top" | "left" | "right" | "background";
  /** top: height in px (60-480). left/right: share of the width in % (20-60). */
  size: number;
  fit: "cover" | "contain";
};

/**
 * brand (default; also every design saved before this field): drawn in the website brand's own style
 * (surface, ink, primary button, fonts, corners, fields); the colours below are not used. custom: the
 * admin's own colours, checked for contrast (QA-88, QA-94).
 */
export type OnsiteDesignStyle = "brand" | "custom";

export type OnsiteDesignLayout = {
  type: OnsiteLayoutType;
  /** Missing = brand. */
  style?: OnsiteDesignStyle;
  position: OnsiteLayoutPosition;
  width: number;
  background: string;
  textColor: string;
  radius: number;
  padding: number;
  gap: number;
  align: OnsiteAlign;
  overlayColor: string;
  overlayOpacity: number;
  closeOnOverlay: boolean;
  showClose: boolean;
  closeColor: string;
  animation: OnsiteAnimation;
  autoCloseSeconds: number;
  media?: OnsiteDesignMedia;
};

type BlockBase = { id: string; hideOn?: OnsiteDevice[] };

export type OnsiteTextBlock = BlockBase & {
  type: "text";
  text: LocalText;
  size: number;
  weight: 400 | 500 | 600 | 700;
  color: string;
  align?: OnsiteAlign;
  italic?: boolean;
  uppercase?: boolean;
  font?: "body" | "heading";
};

export type OnsiteImageBlock = BlockBase & {
  type: "image";
  src: string;
  alt?: LocalText;
  height: number;
  fit: "cover" | "contain";
  radius: number;
  href?: string;
};

export type OnsiteButtonBlock = BlockBase & {
  type: "button";
  label: LocalText;
  action: "link" | "close";
  href?: string;
  background: string;
  color: string;
  radius: number;
  size: "sm" | "md" | "lg";
  fullWidth: boolean;
};

export type OnsiteSpacerBlock = BlockBase & { type: "spacer"; height: number };
export type OnsiteDividerBlock = BlockBase & { type: "divider"; color: string };

export type OnsiteCountdownBlock = BlockBase & {
  type: "countdown";
  /**
   * fixed: runs to `endsAt`, a time the admin typed. offer: runs to the end of the campaign's linked
   * offer in the visitor's market, set by the backend (UAE-G104, QA-90).
   */
  source?: "fixed" | "offer";
  endsAt: string;
  background: string;
  color: string;
  expiredText?: LocalText;
};

export type OnsiteCouponBlock = BlockBase & {
  type: "coupon";
  /**
   * fixed: always `code`. prize: the code the visitor just won on the wheel (thank-you page only);
   * `code` is then only a sample for the playground.
   */
  source?: "fixed" | "prize";
  code: string;
  copyLabel: LocalText;
  copiedLabel: LocalText;
  background: string;
  color: string;
};

/**
 * Email (lead) form. Email is always asked; phone and interests are optional. Consent is always
 * required: the visitor must tick it before submitting. Submitting opens the thank-you page.
 */
export type OnsiteFormBlock = BlockBase & {
  type: "form";
  emailLabel: LocalText;
  emailPlaceholder: LocalText;
  phone: "off" | "optional" | "required";
  phoneLabel: LocalText;
  /** Checkbox choices such as "Exclusive offers". Up to 8. */
  interests: LocalText[];
  interestsLabel: LocalText;
  consentText: LocalText;
  submitLabel: LocalText;
  buttonBackground: string;
  buttonColor: string;
  radius: number;
};

/** Spin-to-win. The platform picks the prize (by weight) when the form is sent, never the browser. */
export type OnsiteWheelSegment = {
  label: LocalText;
  /** The coupon code this slice gives; empty means "no prize". */
  code?: string;
  /** Relative chance, 0-100. 0 = never lands here. */
  weight: number;
  color: string;
};

export type OnsiteWheelBlock = BlockBase & {
  type: "wheel";
  segments: OnsiteWheelSegment[];
  size: number;
  textColor: string;
};

/**
 * A form of Website → Forms: its questions, thank-you and emails are the form's own. The website asks for
 * it in the shopper's language and leaves the block out while the form is off.
 */
export type OnsiteWebsiteFormBlock = BlockBase & { type: "website_form"; formKey: string };

export type OnsiteBlock =
  | OnsiteTextBlock
  | OnsiteImageBlock
  | OnsiteButtonBlock
  | OnsiteSpacerBlock
  | OnsiteDividerBlock
  | OnsiteCountdownBlock
  | OnsiteCouponBlock
  | OnsiteFormBlock
  | OnsiteWheelBlock
  | OnsiteWebsiteFormBlock;

export type OnsiteBlockType = OnsiteBlock["type"];

export type OnsiteDesign = {
  version: 1;
  layout: OnsiteDesignLayout;
  blocks: OnsiteBlock[];
  /** Thank-you page, shown after the form is sent. Only used when there is a form. */
  success?: { blocks: OnsiteBlock[] };
};

/** The same design with every text in one language, ready to draw. */
export type ResolvedBlock =
  | (Omit<OnsiteTextBlock, "text"> & { text: string })
  | (Omit<OnsiteImageBlock, "alt"> & { alt: string })
  | (Omit<OnsiteButtonBlock, "label"> & { label: string })
  | OnsiteSpacerBlock
  | OnsiteDividerBlock
  | OnsiteWebsiteFormBlock
  | (Omit<OnsiteCountdownBlock, "expiredText"> & { expiredText: string })
  | (Omit<OnsiteCouponBlock, "copyLabel" | "copiedLabel"> & { copyLabel: string; copiedLabel: string })
  | (Omit<
      OnsiteFormBlock,
      "emailLabel" | "emailPlaceholder" | "phoneLabel" | "interests" | "interestsLabel" | "consentText" | "submitLabel"
    > & {
      emailLabel: string;
      emailPlaceholder: string;
      phoneLabel: string;
      interests: string[];
      interestsLabel: string;
      consentText: string;
      submitLabel: string;
    })
  | (Omit<OnsiteWheelBlock, "segments"> & {
      /** Codes are left out: the visitor only learns the code they win. */
      segments: Array<{ label: string; color: string }>;
    });

export type ResolvedDesign = {
  version: 1;
  layout: OnsiteDesignLayout;
  blocks: ResolvedBlock[];
  successBlocks: ResolvedBlock[];
  /** The language shown (the shopper's when the design has it, else English). */
  language: string;
  /** Right-to-left: the language shown is written right to left. */
  rtl: boolean;
  /**
   * The linked offer's own page (set by the backend for a campaign tied to an offer): a bar with no
   * link of its own opens it.
   */
  offerHref?: string;
};

/** A text in a language: its own wording when written, else English. */
export function textIn(text: LocalText | undefined, language: string): string {
  if (!text) return "";
  const own = text[baseLanguage(language)];
  return own && own.trim() ? own : text.en;
}

/**
 * Whether a design is written in a language. A campaign does not show on pages in a language it has
 * no texts in (never English copy on an Arabic page); the admin warns before it goes live.
 */
export function designHasLanguage(design: OnsiteDesign, language: string): boolean {
  return designLanguages(design).has(baseLanguage(language) || PAGE_LANGUAGE_FALLBACK);
}

/** WCAG contrast ratio of two #rrggbb colours (1-21); 21 when either is not such a colour. */
export function contrastRatio(a: string, b: string): number {
  const hex = /^#[0-9a-f]{6}$/i;
  if (!hex.test(a) || !hex.test(b)) return 21;
  const luminance = (value: string) => {
    const channel = (at: number) => {
      const c = parseInt(value.slice(at, at + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Readable text on its background: WCAG AA, checked again by the backend for custom colours. */
export const ONSITE_MIN_CONTRAST = 4.5;

/** Text against what it sits on, for each part of a custom-coloured design that fails the check. */
export function contrastProblems(design: OnsiteDesign): Array<{ id: string; ratio: number }> {
  if (design.layout.style !== "custom") return [];
  const out: Array<{ id: string; ratio: number }> = [];
  const check = (id: string, fg: string, bg: string) => {
    const ratio = contrastRatio(fg, bg);
    if (ratio < ONSITE_MIN_CONTRAST) out.push({ id, ratio: Math.round(ratio * 10) / 10 });
  };
  check("layout", design.layout.textColor, design.layout.background);
  for (const block of [...design.blocks, ...(design.success?.blocks ?? [])]) {
    if (block.type === "text") check(block.id, block.color, design.layout.background);
    if (block.type === "button" || block.type === "countdown" || block.type === "coupon")
      check(block.id, block.color, block.background);
    if (block.type === "form") check(block.id, block.buttonColor, block.buttonBackground);
  }
  return out;
}

/** Languages a design is written in: those its main texts (text, buttons, submit) have. */
export function designLanguages(design: OnsiteDesign): Set<string> {
  const out = new Set<string>([PAGE_LANGUAGE_FALLBACK]);
  for (const block of design.blocks) {
    const text =
      block.type === "text"
        ? block.text
        : block.type === "button"
          ? block.label
          : block.type === "form"
            ? block.submitLabel
            : undefined;
    for (const [language, value] of Object.entries(text ?? {})) {
      if (typeof value === "string" && value.trim()) out.add(language);
    }
  }
  return out;
}

/**
 * The design in the shopper's language when it is written in it, else in
 * English (never half and half), as the website shows it. `fill` replaces
 * words like {{first_name}}.
 */
export function resolveDesign(
  design: OnsiteDesign,
  locale: string,
  fill: (text: string) => string = (text) => text,
  /** The repo's right-to-left check (src/lib/i18n). */
  isRtl: (language: string) => boolean = () => false,
): ResolvedDesign {
  const wanted = baseLanguage(locale) || PAGE_LANGUAGE_FALLBACK;
  const language = designLanguages(design).has(wanted) ? wanted : PAGE_LANGUAGE_FALLBACK;
  const pick = (text: LocalText | undefined) => textIn(text, language);
  const resolveBlock = (block: OnsiteBlock): ResolvedBlock => {
    switch (block.type) {
      case "text":
        return { ...block, text: fill(pick(block.text)) };
      case "image":
        return { ...block, alt: pick(block.alt) };
      case "button":
        return { ...block, label: fill(pick(block.label)) };
      case "countdown":
        return { ...block, expiredText: pick(block.expiredText) };
      case "coupon":
        return {
          ...block,
          copyLabel: pick(block.copyLabel),
          copiedLabel: pick(block.copiedLabel),
        };
      case "form":
        return {
          ...block,
          emailLabel: pick(block.emailLabel),
          emailPlaceholder: pick(block.emailPlaceholder),
          phoneLabel: pick(block.phoneLabel),
          interests: block.interests.map((choice) => pick(choice)),
          interestsLabel: pick(block.interestsLabel),
          consentText: pick(block.consentText),
          submitLabel: fill(pick(block.submitLabel)),
        };
      case "wheel":
        return {
          ...block,
          segments: block.segments.map((segment) => ({ label: pick(segment.label), color: segment.color })),
        };
      default:
        return block;
    }
  };
  return {
    version: 1,
    layout: design.layout,
    blocks: design.blocks.map(resolveBlock),
    successBlocks: (design.success?.blocks ?? []).map(resolveBlock),
    language,
    rtl: isRtl(language),
  };
}

/**
 * The design with every link passed through `localize` (the page's market and language prefix:
 * `/offers/x` on `/~URD1/ar` → `/~URD1/ar/offers/x`). Links that leave the site stay as written.
 */
export function withLocalLinks(design: ResolvedDesign, localize: (href: string) => string): ResolvedDesign {
  const fix = (block: ResolvedBlock): ResolvedBlock =>
    (block.type === "button" || block.type === "image") && block.href ? { ...block, href: localize(block.href) } : block;
  return {
    ...design,
    blocks: design.blocks.map(fix),
    successBlocks: design.successBlocks.map(fix),
    ...(design.offerHref ? { offerHref: localize(design.offerHref) } : {}),
  };
}

/** Whether a design has a link of its own (a link button or a linked picture). */
export function hasOwnLink(design: ResolvedDesign): boolean {
  return design.blocks.some(
    (block) => (block.type === "button" && block.action === "link" && Boolean(block.href)) || (block.type === "image" && Boolean(block.href)),
  );
}

/** Time left until `endsAt`, split for display. Null once it has passed. */
export function countdownParts(
  endsAt: string,
  now: number,
): { days: number; hours: number; minutes: number; seconds: number } | null {
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end) || end <= now) return null;
  let left = Math.floor((end - now) / 1000);
  const days = Math.floor(left / 86_400);
  left -= days * 86_400;
  const hours = Math.floor(left / 3600);
  left -= hours * 3600;
  const minutes = Math.floor(left / 60);
  return { days, hours, minutes, seconds: left - minutes * 60 };
}
