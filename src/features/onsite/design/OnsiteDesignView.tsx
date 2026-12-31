"use client";

/**
 * Draws an on-site campaign design (popup, bar or slide-in).
 *
 * SHARED FILE: the same file lives in the admin (src/features/website-management/onsite-design/)
 * and the storefront (src/features/onsite/design/), so the admin playground shows exactly what the
 * website draws. Plain React with inline styles only: no Tailwind, MUI or app imports. Change both
 * copies together.
 *
 * `frame="viewport"`: on the website, fixed over the page. `frame="canvas"`: inside a positioned
 * box (the admin preview). `frame="slot"`: a bar drawn in the header's announcement slot, as page
 * chrome (QA-90). `frame="sheet"`: the content only, inside the website's bottom sheet on phones
 * (QA-88). With `editing`, clicks select blocks instead of acting.
 *
 * Brand style (QA-88, QA-94): unless the design's colours are a custom choice (`layout.style ===
 * "custom"`), every block takes the brand's own tokens (--brand-surface, --brand-ink, --brand-accent
 * …, set per brand at the page root), never the colours a template stamped.
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  countdownParts,
  hasOwnLink,
  type OnsiteDevice,
  type OnsiteDesignLayout,
  type ResolvedBlock,
  type ResolvedDesign,
} from "./onsiteDesign";
import { SizedImage } from "@/components/ui/SizedImage";

export type OnsiteDesignEditing = {
  selectedId: string | null;
  /** A block id, "layout" for the box itself, or null. */
  onSelect: (id: string | null) => void;
};

/**
 * The words the drawing itself uses (not the design's own text). The website passes them in the
 * page's language; without them (the admin playground) the English defaults below apply.
 */
export type OnsiteDesignWords = {
  invalidEmail: string;
  phoneRequired: string;
  consentRequired: string;
  failed: string;
  unavailable: string;
  timeLeft: string;
  /** Countdown units under each number ("d", "h", "m", "s" in English). */
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  close: string;
  message: string;
  /** Under a prize code that works only once the email is confirmed (UAE-G313). */
  confirmEmailToUse: string;
};

export const ONSITE_DESIGN_WORDS: OnsiteDesignWords = {
  invalidEmail: "Please enter a valid email address.",
  phoneRequired: "Please enter your phone number.",
  consentRequired: "Please tick the box to agree.",
  failed: "Something went wrong. Please try again.",
  unavailable: "This form is not available right now.",
  timeLeft: "Time left",
  days: "d",
  hours: "h",
  minutes: "m",
  seconds: "s",
  close: "Close",
  message: "Message",
  confirmEmailToUse: "Confirm your email with the link we just sent you. Your code works once it is confirmed.",
};

/** What the email form sends. `interests` are the indexes of the ticked choices. */
export type OnsiteLeadPayload = { email: string; phone: string; interests: number[]; consent: boolean };

/**
 * What the platform answers: for a wheel, the slice it landed on and the winner's own code (empty =
 * no prize). `confirmEmailToUse`: the market confirms sign-ups, so the code works once the email is
 * confirmed (UAE-G313).
 */
export type OnsiteLeadResult = {
  prize: { index: number; label: string; code: string; confirmEmailToUse?: boolean } | null;
};

export type OnsiteDesignViewProps = {
  design: ResolvedDesign;
  device: OnsiteDevice;
  frame: "viewport" | "canvas" | "slot" | "sheet";
  onClose: () => void;
  /** A link in the message was followed (button or image link). */
  onCta?: () => void;
  /** Sends the email form. Rejects with an Error whose message is shown to the visitor. */
  onLead?: (payload: OnsiteLeadPayload) => Promise<OnsiteLeadResult>;
  editing?: OnsiteDesignEditing;
  /** Editing only: which page to draw (the form page or the thank-you page). */
  page?: "main" | "success";
  /** The drawing's own words in the page's language (English when left out). */
  words?: Partial<OnsiteDesignWords>;
  /** Draws a form of Website → Forms; without it (the admin preview) its place is shown while editing. */
  websiteForm?: (formKey: string) => ReactNode;
  /**
   * `frame="viewport"` popup: the site's own modal dialog to draw it in (the storefront passes its
   * one ModalDialog, so Back closes the popup like every other overlay, owner 2026-12-12). Left
   * out: a native modal <dialog> of this file's own.
   */
  modal?: (props: { label: string; onClose: () => void; children: ReactNode }) => ReactNode;
};

/** Shared by the blocks of one drawing: the prize won, and how to send the form. */
type DrawContext = {
  editing: boolean;
  /** Thank-you page: the prize won (or a sample while editing). */
  prize: { label: string; code: string; confirmEmailToUse?: boolean } | null;
  /** Main page: the slice the wheel must stop on, once the platform has drawn it. */
  spinTo: number | null;
  submit: (payload: OnsiteLeadPayload) => Promise<void>;
  words: OnsiteDesignWords;
  websiteForm?: (formKey: string) => ReactNode;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SPIN_MS = 4200;

// "Currency Signs" first: prices in dirhams and riyals are written with their signs (UAE-G900).
const HEADING_FONT = "var(--font-currency-signs), var(--font-heading, var(--font-serif, Georgia, 'Times New Roman', serif))";
const BODY_FONT = "var(--font-body, var(--font-sans, inherit))";

/**
 * The colours, corners and type a drawing uses. Brand style reads the brand's root tokens (each
 * brand's root-tokens.css; on another page, such as the admin canvas, the neutral fallbacks);
 * custom style the design's own colours.
 */
type Palette = {
  custom: boolean;
  surface: string;
  ink: string;
  /** Soft panel behind countdown numbers. */
  soft: string;
  line: string;
  accent: string;
  onAccent: string;
  buttonRadius: string | number;
  fieldRadius: string | number;
  panelRadius: string | number;
  headingFont: string;
  bodyFont: string;
};

// The page that draws a campaign sets these (each brand's root-tokens.css on the website; the
// admin canvas its own neutral values), so no colour lives here (UAE-G455).
const BRAND_PALETTE: Palette = {
  custom: false,
  surface: "var(--brand-surface)",
  ink: "var(--brand-ink)",
  soft: "color-mix(in srgb, var(--brand-ink) 7%, var(--brand-surface))",
  line: "var(--brand-line)",
  accent: "var(--brand-accent)",
  onAccent: "var(--brand-on-accent)",
  buttonRadius: "var(--brand-button-radius)",
  fieldRadius: "var(--brand-field-radius)",
  panelRadius: "var(--brand-panel-radius)",
  headingFont: "var(--font-currency-signs, inherit), var(--brand-font-heading, var(--font-site, inherit))",
  bodyFont: "var(--font-site, inherit)",
};

/** The palette of a design: the brand's, unless its colours are a custom choice. */
function paletteOf(layout: OnsiteDesignLayout): Palette {
  if (layout.style !== "custom") return BRAND_PALETTE;
  return {
    custom: true,
    surface: layout.background,
    ink: layout.textColor,
    soft: layout.background,
    line: hexToRgba(layout.textColor, 0.2),
    accent: layout.textColor,
    onAccent: layout.background,
    buttonRadius: 8,
    fieldRadius: 8,
    panelRadius: layout.radius,
    headingFont: HEADING_FONT,
    bodyFont: BODY_FONT,
  };
}

const PaletteContext = createContext<Palette>(BRAND_PALETTE);

/** A block's own colours in custom style; the brand's in brand style. */
function useColors(custom: { fg: string; bg: string }, brand: { fg: string; bg: string }) {
  const palette = useContext(PaletteContext);
  return palette.custom ? custom : brand;
}

/** The smallest touch target (WCAG 2.5.5, the site's own buttons). */
const TOUCH = 44;

/** Space between a bar's last item and its close button, so a near miss never closes the bar. */
const CLOSE_GAP = 8;
/** A popup's × sits this far in from its top corner. */
const CLOSE_INSET = 4;
const BUTTON_PADDING = { sm: "8px 16px", md: "11px 22px", lg: "14px 30px" } as const;
const BUTTON_FONT = { sm: 13, md: 14, lg: 16 } as const;
const Z_INDEX = 220;

function hexToRgba(hex: string, alpha: number): string {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#000000";
  const r = parseInt(value.slice(1, 3), 16);
  const g = parseInt(value.slice(3, 5), 16);
  const b = parseInt(value.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function animationName(layout: OnsiteDesignLayout): string | null {
  if (layout.animation === "none") return null;
  if (layout.animation === "fade") return "sa-onsite-fade";
  if (layout.animation === "zoom") return "sa-onsite-zoom";
  return layout.position === "top" ? "sa-onsite-slide-down" : "sa-onsite-slide-up";
}

const KEYFRAMES = `
@keyframes sa-onsite-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes sa-onsite-zoom { from { opacity: 0; transform: scale(.92) } to { opacity: 1; transform: scale(1) } }
@keyframes sa-onsite-slide-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
@keyframes sa-onsite-slide-down { from { opacity: 0; transform: translateY(-24px) } to { opacity: 1; transform: translateY(0) } }
@media (prefers-reduced-motion: reduce) { [data-onsite-box] { animation: none !important } }
`;

function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

function Countdown({
  block,
  words,
  compact = false,
  wraps = false,
}: {
  block: Extract<ResolvedBlock, { type: "countdown" }>;
  words: OnsiteDesignWords;
  /** In a bar: one line of text ("2d 10h 05m 12s"), no boxes. */
  compact?: boolean;
  /** A phone's bar: the line's 13px type, so two stacked lines fit the slot. */
  wraps?: boolean;
}) {
  const palette = useContext(PaletteContext);
  const colors = useColors({ fg: block.color, bg: block.background }, { fg: palette.ink, bg: palette.soft });
  const timeLeft = words.timeLeft;
  const now = useNow(true);
  // No end (an offer with none, or an untied countdown nobody gave a time): nothing to count down to.
  if (!block.endsAt) return null;
  const parts = countdownParts(block.endsAt, now);
  if (!parts) {
    return block.expiredText ? (
      <div style={{ color: colors.fg, background: compact ? "transparent" : colors.bg, borderRadius: 8, padding: compact ? 0 : "10px 14px", fontSize: 14 }}>
        {block.expiredText}
      </div>
    ) : null;
  }
  const all: Array<[number, string]> = [
    [parts.days, words.days],
    [parts.hours, words.hours],
    [parts.minutes, words.minutes],
    [parts.seconds, words.seconds],
  ];
  // A phone's bar counts three units: days, hours, minutes while days are left, then hours, minutes,
  // seconds on the last day. Four units pushed the label onto its own line above the timer at 375px
  // (owner 2026-12-13: "see the cramped state in mobile header of promotions").
  const cells = wraps ? (parts.days > 0 ? all.slice(0, 3) : all.slice(1)) : all;
  if (compact) {
    // One line, in the page's own direction: each unit is its own isolated piece ("7 d", "06 h") with
    // a gap, so Arabic units never run into the numbers (QA-109). It never shrinks: on a phone, when it
    // and the label do not fit side by side, the label moves above it (QA-134).
    return (
      <span
        role="timer"
        aria-label={timeLeft}
        style={{
          display: "inline-flex",
          gap: "0.4em",
          flexShrink: 0,
          fontVariantNumeric: "tabular-nums",
          fontWeight: 600,
          whiteSpace: "nowrap",
          color: palette.custom ? colors.fg : "inherit",
          // A phone's line is the label's 13px at 1.2, so label and timer stacked stay inside 32px (QA-90).
          ...(wraps ? { fontSize: 13, lineHeight: 1.2 } : {}),
        }}
      >
        {cells.map(([value, unit], index) => (
          <bdi key={unit}>
            {index ? String(value).padStart(2, "0") : value}
            {"\u00a0"}
            {unit}
          </bdi>
        ))}
      </span>
    );
  }
  return (
    <div style={{ display: "flex", gap: 8, justifyContent: "center" }} dir="ltr" aria-label={timeLeft}>
      {cells.map(([value, unit]) => (
        <div
          key={unit}
          style={{
            minWidth: 52,
            padding: "8px 6px",
            borderRadius: 8,
            background: colors.bg,
            color: colors.fg,
            textAlign: "center",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.1 }}>{String(value).padStart(2, "0")}</div>
          <div style={{ fontSize: 11, opacity: 0.8, textTransform: "uppercase" }}>{unit}</div>
        </div>
      ))}
    </div>
  );
}

function Coupon({
  block,
  editing,
  prize,
  words,
}: {
  block: Extract<ResolvedBlock, { type: "coupon" }>;
  editing: boolean;
  prize: DrawContext["prize"];
  words: OnsiteDesignWords;
}) {
  const [copied, setCopied] = useState(false);
  const palette = useContext(PaletteContext);
  const colors = useColors({ fg: block.color, bg: block.background }, { fg: palette.ink, bg: palette.surface });
  // A prize coupon shows the code just won; while editing, the sample code stands in.
  const code = block.source === "prize" ? (editing ? block.code : (prize?.code ?? "")) : block.code;
  const copy = () => {
    if (editing) return;
    void navigator.clipboard?.writeText(code).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      },
      () => undefined,
    );
  };
  if (!code) return null;
  // The winner's code is a draft until the email is confirmed: say so under it (UAE-G313).
  const confirmFirst = block.source === "prize" && !editing && Boolean(prize?.confirmEmailToUse);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          border: `1.5px dashed ${colors.fg}`,
          background: colors.bg,
          color: colors.fg,
          borderRadius: 10,
          padding: "8px 8px 8px 14px",
        }}
      >
        <span dir="ltr" style={{ fontWeight: 700, letterSpacing: "0.08em", fontSize: 16 }}>
          {code}
        </span>
        <button
          type="button"
          onClick={copy}
          style={{
            border: "none",
            cursor: "pointer",
            borderRadius: 8,
            padding: "7px 12px",
            minHeight: 36,
            background: colors.fg,
            color: colors.bg,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {copied ? block.copiedLabel : block.copyLabel}
        </button>
      </div>
      {confirmFirst ? (
        <p data-onsite-confirm-email style={{ margin: 0, fontSize: 12.5, lineHeight: 1.4, opacity: 0.85 }}>
          {words.confirmEmailToUse}
        </p>
      ) : null}
    </div>
  );
}

/** A text field in the brand's field style (border, corners, 46px like the site's own fields). */
function fieldStyle(palette: Palette): CSSProperties {
  return {
    width: "100%",
    boxSizing: "border-box",
    minHeight: 46,
    padding: "10px 14px",
    borderRadius: palette.fieldRadius,
    border: `1px solid ${palette.line}`,
    background: palette.surface,
    color: palette.ink,
    fontSize: 16,
    fontFamily: "inherit",
  };
}

function LeadForm({ block, ctx }: { block: Extract<ResolvedBlock, { type: "form" }>; ctx: DrawContext }) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [picked, setPicked] = useState<number[]>([]);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const palette = useContext(PaletteContext);
  const field = fieldStyle(palette);
  const button = useColors(
    { fg: block.buttonColor, bg: block.buttonBackground },
    { fg: palette.onAccent, bg: palette.accent },
  );
  // A tick box is 20px, its whole row a 44px target (QA-88: 13px boxes were hard to hit).
  const tick: CSSProperties = { width: 20, height: 20, margin: 0, flexShrink: 0, accentColor: palette.custom ? undefined : palette.accent };
  const tickRow: CSSProperties = { display: "flex", alignItems: "center", gap: 10, minHeight: TOUCH, cursor: "pointer" };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (ctx.editing || busy) return;
    // Instant feedback before sending; the server checks the same rules (LEAD_* codes).
    if (!EMAIL_PATTERN.test(email.trim())) return setError(ctx.words.invalidEmail);
    if (block.phone === "required" && !phone.trim()) return setError(ctx.words.phoneRequired);
    if (!consent) return setError(ctx.words.consentRequired);
    setError("");
    setBusy(true);
    try {
      await ctx.submit({ email: email.trim(), phone: phone.trim(), interests: picked, consent });
    } catch (problem) {
      setError(problem instanceof Error && problem.message ? problem.message : ctx.words.failed);
      setBusy(false);
    }
  };

  const label: CSSProperties = { display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6, textAlign: "start" };
  return (
    <form
      onSubmit={(event) => void send(event)}
      noValidate
      style={{ display: "flex", flexDirection: "column", gap: 12, pointerEvents: ctx.editing ? "none" : undefined }}
    >
      <div>
        <label style={label}>
          {block.emailLabel} <span aria-hidden>*</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            placeholder={block.emailPlaceholder}
            onChange={(event) => setEmail(event.target.value)}
            style={{ ...field, marginTop: 6, fontWeight: 400 }}
            dir="ltr"
          />
        </label>
      </div>
      {block.phone !== "off" ? (
        <div>
          <label style={label}>
            {block.phoneLabel} {block.phone === "required" ? <span aria-hidden>*</span> : null}
            <input
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              style={{ ...field, marginTop: 6, fontWeight: 400 }}
              dir="ltr"
            />
          </label>
        </div>
      ) : null}
      {block.interests.length ? (
        <fieldset style={{ border: "none", margin: 0, padding: 0, textAlign: "start" }}>
          {block.interestsLabel ? <legend style={{ ...label, padding: 0 }}>{block.interestsLabel}</legend> : null}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px" }}>
            {block.interests.map((choice, index) => (
              <label key={choice + index} style={{ ...tickRow, fontSize: 14 }}>
                <input
                  type="checkbox"
                  style={tick}
                  checked={picked.includes(index)}
                  onChange={(event) =>
                    setPicked((list) => (event.target.checked ? [...list, index] : list.filter((i) => i !== index)))
                  }
                />
                {choice}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <label style={{ ...tickRow, alignItems: "flex-start", paddingBlock: 12, boxSizing: "border-box", fontSize: 13, lineHeight: 1.45, textAlign: "start" }}>
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          style={{ ...tick, marginTop: 0 }}
          required
        />
        <span>
          {block.consentText} <span aria-hidden>*</span>
        </span>
      </label>
      {error ? (
        <div role="alert" style={{ color: "#b42318", fontSize: 13, textAlign: "start" }}>
          {error}
        </div>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        style={{
          border: "none",
          cursor: busy ? "wait" : "pointer",
          borderRadius: palette.custom ? block.radius : palette.buttonRadius,
          minHeight: TOUCH + 4,
          padding: "12px 18px",
          fontSize: 15,
          fontFamily: "inherit",
          fontWeight: 600,
          background: button.bg,
          color: button.fg,
          opacity: busy ? 0.7 : 1,
        }}
      >
        {busy ? "…" : block.submitLabel}
      </button>
    </form>
  );
}

/** A wheel of slices with a pointer on top. It spins to `spinTo` once the platform has drawn the prize. */
function Wheel({ block, spinTo }: { block: Extract<ResolvedBlock, { type: "wheel" }>; spinTo: number | null }) {
  const count = block.segments.length;
  const slice = 360 / count;
  // Turns several times, then stops with the chosen slice's middle under the pointer.
  const rotation = spinTo === null ? 0 : 360 * 6 + (360 - (spinTo * slice + slice / 2));
  const r = 100;
  const point = (angle: number, radius = r) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return [r + radius * Math.cos(rad), r + radius * Math.sin(rad)];
  };
  return (
    <div style={{ position: "relative", width: block.size, maxWidth: "100%", margin: "0 auto" }} aria-hidden>
      <div
        style={{
          position: "absolute",
          top: -4,
          left: "50%",
          transform: "translateX(-50%)",
          width: 0,
          height: 0,
          borderLeft: "12px solid transparent",
          borderRight: "12px solid transparent",
          borderTop: "22px solid #c0392b",
          zIndex: 1,
          filter: "drop-shadow(0 2px 2px rgba(0,0,0,.3))",
        }}
      />
      <svg
        viewBox="0 0 200 200"
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          transform: `rotate(${rotation}deg)`,
          transition: spinTo === null ? undefined : `transform ${SPIN_MS}ms cubic-bezier(.17,.67,.12,.99)`,
        }}
      >
        {block.segments.map((segment, index) => {
          const start = index * slice;
          const end = start + slice;
          const [x1, y1] = point(start);
          const [x2, y2] = point(end);
          const large = slice > 180 ? 1 : 0;
          const [tx, ty] = point(start + slice / 2, r * 0.62);
          return (
            <g key={index}>
              <path d={`M${r},${r} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} Z`} fill={segment.color} stroke="#ffffff" strokeWidth={1.5} />
              <text
                x={tx}
                y={ty}
                fill={block.textColor}
                fontSize={count > 8 ? 8 : 10}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(${start + slice / 2}, ${tx}, ${ty})`}
              >
                {segment.label.length > 14 ? `${segment.label.slice(0, 13)}…` : segment.label}
              </text>
            </g>
          );
        })}
        <circle cx={r} cy={r} r={14} fill="#ffffff" stroke="rgba(0,0,0,.15)" />
      </svg>
    </div>
  );
}

function BlockView({
  block,
  layout,
  editing,
  onClose,
  onCta,
  ctx,
  inBar = false,
  barWraps = false,
}: {
  block: ResolvedBlock;
  layout: OnsiteDesignLayout;
  editing: boolean;
  onClose: () => void;
  onCta?: () => void;
  ctx: DrawContext;
  /** Drawn inside a bar: one line, compact countdown. */
  inBar?: boolean;
  /** A phone's bar: label and timer share the line when both fit whole, else the label goes above. */
  barWraps?: boolean;
}): ReactNode {
  const palette = useContext(PaletteContext);
  const follow = (event: MouseEvent) => {
    if (editing) {
      event.preventDefault();
      return;
    }
    onCta?.();
  };
  switch (block.type) {
    case "text": {
      // {{prize}} on the thank-you page becomes the slice won.
      const text = block.text.replace(/\{\{\s*prize\s*\}\}/g, ctx.prize?.label ?? "");
      if (!text.trim()) return null;
      // In a bar: one line that shrinks with "…", never a column of single letters (QA-109:
      // the wrapping rules used to come last and won, so the label shrank to one letter wide).
      // On a phone the label is never squeezed beside the timer: it moves above it (QA-134). Two
      // 13px lines stay inside the slot's 32px, so the bar still fits 44px (QA-90).
      const barText: CSSProperties | undefined = inBar
        ? barWraps
          ? {
              fontSize: Math.min(block.size, 13),
              lineHeight: 1.2,
              whiteSpace: "nowrap",
              wordBreak: "normal",
              overflow: "hidden",
              textOverflow: "ellipsis",
              // Whole, at its own width: when it and the timer do not fit side by side the bar's line
              // wraps and the label takes the line above the timer (QA-134: squeezed beside the timer
              // it was cut mid-word at 320px). Only a headline wider than the whole bar gets "…".
              maxWidth: "100%",
              minWidth: 0,
              flex: "0 1 auto",
            }
          : {
              fontSize: Math.min(block.size, 14),
              lineHeight: 1.25,
              whiteSpace: "nowrap",
              wordBreak: "normal",
              overflow: "hidden",
              textOverflow: "ellipsis",
              minWidth: 0,
              flex: "0 1 auto",
            }
        : undefined;
      return (
        <div
          style={{
            margin: 0,
            fontSize: block.size,
            fontWeight: block.weight,
            // In brand style the text takes the surface's ink (a bar: the announcement's own colour).
            color: palette.custom ? block.color : inBar ? "inherit" : palette.ink,
            textAlign: block.align ?? layout.align,
            fontStyle: block.italic ? "italic" : undefined,
            textTransform: block.uppercase ? "uppercase" : undefined,
            letterSpacing: block.uppercase ? "0.04em" : undefined,
            fontFamily: block.font === "heading" ? palette.headingFont : palette.bodyFont,
            lineHeight: 1.3,
            whiteSpace: "pre-line",
            wordBreak: "break-word",
            ...barText,
          }}
        >
          {text}
        </div>
      );
    }
    case "image": {
      if (!block.src) return editing ? <ImagePlaceholder height={block.height} radius={block.radius} /> : null;
      const image = (
        // Admin-provided URL: optimised where the host allows it, else shown as sent (UAE-G1173).
        <SizedImage
          width={640}
          sizes="(max-width: 767px) 100vw, 640px"
          src={block.src}
          alt={block.alt}
          style={{
            display: "block",
            width: "100%",
            height: block.height,
            objectFit: block.fit,
            borderRadius: block.radius,
          }}
        />
      );
      return block.href ? (
        <a href={block.href} onClick={follow} data-onsite-cta>
          {image}
        </a>
      ) : (
        image
      );
    }
    case "button": {
      const style: CSSProperties = {
        display: block.fullWidth ? "flex" : "inline-flex",
        width: block.fullWidth ? "100%" : undefined,
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",
        padding: BUTTON_PADDING[block.size],
        fontSize: BUTTON_FONT[block.size],
        fontWeight: 600,
        borderRadius: palette.custom ? block.radius : palette.buttonRadius,
        background: palette.custom ? block.background : palette.accent,
        color: palette.custom ? block.color : palette.onAccent,
        fontFamily: "inherit",
        minHeight: inBar ? 28 : TOUCH,
        ...(inBar ? { padding: "4px 12px", fontSize: 13, whiteSpace: "nowrap" as const } : {}),
        border: "none",
        cursor: "pointer",
        textDecoration: "none",
      };
      const wrap: CSSProperties = { textAlign: layout.align };
      if (block.action === "close") {
        return (
          <div style={wrap}>
            <button type="button" style={style} onClick={() => !editing && onClose()}>
              {block.label}
            </button>
          </div>
        );
      }
      return (
        <div style={wrap}>
          <a href={block.href} style={style} onClick={follow} data-onsite-cta>
            {block.label}
          </a>
        </div>
      );
    }
    case "spacer":
      return <div style={{ height: block.height }} aria-hidden />;
    case "divider":
      return <hr style={{ border: "none", borderTop: `1px solid ${palette.custom ? block.color : palette.line}`, margin: 0 }} />;
    case "countdown":
      return <Countdown block={block} words={ctx.words} compact={inBar} wraps={inBar && barWraps} />;
    case "coupon":
      return <Coupon block={block} editing={editing} prize={ctx.prize} words={ctx.words} />;
    case "form":
      return <LeadForm block={block} ctx={ctx} />;
    case "wheel":
      return <Wheel block={block} spinTo={ctx.spinTo} />;
    case "website_form":
      return ctx.websiteForm ? ctx.websiteForm(block.formKey) : editing ? <ImagePlaceholder height={180} /> : null;
    default:
      return null;
  }
}

/** Where a picture will go, while the admin has not chosen one yet (never drawn on the website). */
function ImagePlaceholder({ height, radius, width }: { height: number | string; radius?: number; width?: string }) {
  return (
    <div
      style={{
        height,
        width: width ?? "100%",
        flexShrink: 0,
        borderRadius: radius ?? 0,
        background: "repeating-linear-gradient(45deg, #e7ddcb, #e7ddcb 10px, #efe7da 10px, #efe7da 20px)",
        color: "#857565",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 13,
        fontFamily: BODY_FONT,
      }}
    >
      Add your image
    </div>
  );
}

function Selectable({
  id,
  editing,
  children,
  inline,
}: {
  id: string;
  editing?: OnsiteDesignEditing;
  children: ReactNode;
  inline?: boolean;
}) {
  if (!editing) return <>{children}</>;
  const selected = editing.selectedId === id;
  return (
    <div
      data-onsite-block={id}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`Edit element ${id}`}
      onClick={(event) => {
        event.stopPropagation();
        editing.onSelect(id);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          editing.onSelect(id);
        }
      }}
      onFocus={(event) => {
        if (!selected) event.currentTarget.style.outline = "2px dashed #3b82f6";
      }}
      onBlur={(event) => {
        if (!selected) event.currentTarget.style.outline = "1px dashed transparent";
      }}
      style={{
        position: "relative",
        cursor: "pointer",
        display: inline ? "inline-block" : undefined,
        outline: selected ? "2px solid #3b82f6" : "1px dashed transparent",
        outlineOffset: 2,
        borderRadius: 4,
      }}
      onMouseEnter={(event) => {
        if (!selected) event.currentTarget.style.outline = "1px dashed #93c5fd";
      }}
      onMouseLeave={(event) => {
        if (!selected) event.currentTarget.style.outline = "1px dashed transparent";
      }}
    >
      {children}
    </div>
  );
}

export function OnsiteDesignView({
  design,
  device,
  frame,
  onClose,
  onCta,
  onLead,
  editing,
  page = "main",
  words: wordsProp,
  websiteForm,
  modal: Modal,
}: OnsiteDesignViewProps) {
  const words = { ...ONSITE_DESIGN_WORDS, ...wordsProp };
  const { layout } = design;
  const palette = paletteOf(layout);
  const isEditing = Boolean(editing);
  // After the form is sent: the platform's answer (and, for a wheel, the slice to spin to).
  const [result, setResult] = useState<OnsiteLeadResult | null>(null);
  const [spinTo, setSpinTo] = useState<number | null>(null);
  const showSuccess = isEditing ? page === "success" : result !== null;
  const blocks = useMemo(
    () => (showSuccess ? design.successBlocks : design.blocks).filter((block) => !block.hideOn?.includes(device)),
    [design.blocks, design.successBlocks, showSuccess, device],
  );
  const wheel = design.blocks.find((block) => block.type === "wheel");
  const hasWebsiteForm = design.blocks.some((block) => block.type === "website_form");
  // While editing, the thank-you page shows a sample prize (the first slice) so it reads naturally.
  const samplePrize = wheel && wheel.type === "wheel" ? { label: wheel.segments[0]?.label ?? "", code: "" } : null;
  const ctx: DrawContext = {
    editing: isEditing,
    prize: isEditing ? samplePrize : (result?.prize ?? null),
    spinTo,
    words,
    websiteForm,
    submit: async (payload) => {
      if (!onLead) throw new Error(words.unavailable);
      const answer = await onLead(payload);
      if (answer.prize && wheel) {
        setSpinTo(answer.prize.index);
        window.setTimeout(() => setResult(answer), SPIN_MS + 600);
      } else {
        setResult(answer);
      }
    },
  };

  useEffect(() => {
    // Never closed under somebody who is filling in a form.
    if (isEditing || hasWebsiteForm || layout.autoCloseSeconds <= 0) return;
    const timer = window.setTimeout(onClose, layout.autoCloseSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [isEditing, hasWebsiteForm, layout.autoCloseSeconds, onClose]);

  const position = frame === "viewport" ? "fixed" : "absolute";
  const isBar = layout.type === "bar";
  const isPopup = layout.type === "popup";
  // A popup over the website is a native modal <dialog> (UAE-G373): the page behind is inert, Tab
  // stays in the popup, Escape closes it, and focus comes back to where it was. In the admin's
  // canvas (and while editing) it stays a plain box.
  const isModal = isPopup && !isEditing && frame === "viewport";
  // In the announcement slot or a sheet the website places the drawing; it is not fixed over the page.
  const inSlot = frame === "slot";
  const inSheet = frame === "sheet";
  // A bar in the slot is one line; on a phone a chevron opens the rest (QA-90: ≤44px).
  const [expanded, setExpanded] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // A bar in the header is page chrome: Escape belongs to the page, not to it.
    if (isEditing || isModal || inSlot) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isEditing, isModal, inSlot, onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isModal || !dialog) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    (
      dialog.querySelector<HTMLElement>("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])") ??
      dialog
    ).focus();
    const onCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    dialog.addEventListener("cancel", onCancel);
    return () => {
      dialog.removeEventListener("cancel", onCancel);
      if (dialog.open) dialog.close();
      previous?.focus();
    };
  }, [isModal, onClose]);
  const mobile = device === "mobile";
  const media = layout.media;
  const split = media && (media.position === "left" || media.position === "right") && !mobile && !isBar;
  const anim = animationName(layout);

  const box: CSSProperties = {
    position: "relative",
    boxSizing: "border-box",
    // Brand style: a bar in the slot takes the announcement bar's own look; a popup the brand's surface.
    background: palette.custom ? layout.background : inSlot ? "transparent" : palette.surface,
    color: palette.custom ? layout.textColor : inSlot ? "inherit" : palette.ink,
    borderRadius: isBar || inSheet ? 0 : palette.custom ? layout.radius : palette.panelRadius,
    overflow: "hidden",
    boxShadow: inSlot || inSheet ? "none" : isBar ? "0 -2px 12px rgba(0,0,0,.12)" : "0 18px 50px rgba(0,0,0,.25)",
    fontFamily: palette.bodyFont,
    textAlign: layout.align,
    width: isBar || inSheet ? "100%" : `min(${layout.width}px, calc(100% - 32px))`,
    maxHeight: isBar || inSheet ? undefined : "calc(100% - 32px)",
    overflowY: isBar || inSheet ? undefined : "auto",
    display: split ? "flex" : "block",
    flexDirection: split && media?.position === "right" ? "row-reverse" : "row",
    animation: inSlot || inSheet ? undefined : anim ? `${anim} .35s ease-out both` : undefined,
    backgroundImage: media?.position === "background" && media.src ? `url("${media.src}")` : undefined,
    backgroundSize: media?.position === "background" ? media.fit : undefined,
    backgroundPosition: "center",
  };

  // A popup or slide-in's × sits in the top corner (4px in, 44px): the first text starts below it,
  // so a long headline never runs under it (it did at 360px wide). Not when a picture on top or
  // beside the text takes that corner.
  const closeOverText =
    layout.showClose &&
    !isBar &&
    !inSheet &&
    !(media && media.position === "top" && (media.src || isEditing)) &&
    !(split && media?.position === "right");
  const content: CSSProperties = {
    padding: inSlot
      ? "0 4px"
      : isBar
        ? `${Math.min(layout.padding, 16)}px ${Math.max(layout.padding, 16)}px`
        : inSheet
          ? `4px 20px max(20px, env(safe-area-inset-bottom))`
          : closeOverText
            ? `${Math.max(layout.padding, TOUCH + CLOSE_INSET)}px ${layout.padding}px ${layout.padding}px`
            : layout.padding,
    display: "flex",
    // In the slot a bar is a row on every screen (a phone shows the rest under the chevron).
    flexDirection: inSlot ? (expanded ? "column" : "row") : isBar && !mobile ? "row" : "column",
    // A phone's bar wraps: the label goes above the timer when both do not fit whole side by side
    // (QA-134), with no line gap so the two lines stay within 32px.
    flexWrap: (isBar && !inSlot) || (inSlot && mobile && !expanded) ? "wrap" : "nowrap",
    rowGap: inSlot ? 0 : layout.gap,
    alignItems: inSlot ? "center" : isBar && !mobile ? "center" : "stretch",
    // "safe": when the line is fuller than the screen it starts at the edge instead of spilling past
    // both ends (it spilled into the ×'s space at 320/375).
    justifyContent: isBar ? (inSlot ? "safe center" : "center") : undefined,
    columnGap: inSlot ? 10 : layout.gap,
    // The header's top bar adds its own 6px above and below: one line stays within 44px (QA-90).
    minHeight: inSlot ? 32 : undefined,
    overflow: inSlot && !expanded ? "hidden" : undefined,
    flex: 1,
    minWidth: 0,
    // The × keeps its own 44px at the line's end plus a gap, so a tap on the timer never lands on it
    // (QA-109).
    paddingInlineEnd: inSlot ? TOUCH + CLOSE_GAP : layout.showClose && isBar ? 44 : undefined,
  };

  const mediaHeight = media ? (split ? "auto" : media.position === "top" ? media.size : 160) : 0;
  const mediaView =
    media && media.position !== "background" && !media.src ? (
      isEditing ? (
        <ImagePlaceholder height={split ? "auto" : mediaHeight} width={split ? `${media.size}%` : undefined} />
      ) : null
    ) : media && media.position !== "background" ? (
      // Admin-provided URL: optimised where the host allows it, else shown as sent (UAE-G1173).
      <SizedImage
        width={640}
        sizes="(max-width: 767px) 100vw, 640px"
        src={media.src}
        alt=""
        style={{
          display: "block",
          objectFit: media.fit,
          width: split ? `${media.size}%` : "100%",
          // Left/right images sit on top on phones, at a fixed height.
          height: mediaHeight,
          flexShrink: 0,
          alignSelf: "stretch",
        }}
      />
    ) : null;

  // A sheet has its own close; a bar in the slot always has one (it is how it goes away).
  const close = (layout.showClose || inSlot) && !inSheet ? (
    <button
      type="button"
      aria-label={words.close}
      onClick={(event) => {
        event.stopPropagation();
        if (!isEditing) onClose();
      }}
      style={{
        position: "absolute",
        top: inSlot ? "50%" : CLOSE_INSET,
        insetInlineEnd: inSlot ? 0 : CLOSE_INSET,
        transform: inSlot ? "translateY(-50%)" : undefined,
        zIndex: 1,
        // 44px touch target (QA-88: the 32px close was too small on phones).
        width: TOUCH,
        height: inSlot ? 32 : TOUCH,
        border: "none",
        borderRadius: "50%",
        cursor: "pointer",
        background: "transparent",
        color: palette.custom ? layout.closeColor : "currentColor",
        display: "grid",
        placeItems: "center",
        padding: 0,
      }}
    >
      {/* Drawn, not the "×" letter: a wide shop font squashed it (owner, 2026-12-17). */}
      <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d="M5 5l10 10M15 5L5 15" />
      </svg>
    </button>
  ) : null;

  // A bar tied to an offer with no link of its own opens the offer: the whole line is the link.
  const barLink = inSlot && !isEditing && design.offerHref && !hasOwnLink(design) ? design.offerHref : null;
  const contentView = barLink ? (
    <a
      href={barLink}
      onClick={() => onCta?.()}
      data-onsite-cta
      style={{ ...content, color: "inherit", textDecoration: "none" }}
    >
      {blocks.map((block) => (
        <BlockView key={block.id} block={block} layout={layout} editing={false} onClose={onClose} onCta={onCta} ctx={ctx} inBar barWraps={mobile} />
      ))}
      {/* On a phone no taller than a 13px line at 1.2, so a stacked bar stays within 32px. */}
      <span aria-hidden style={{ fontSize: mobile ? 15 : 18, lineHeight: 1, flexShrink: 0 }}>
        {design.rtl ? "‹" : "›"}
      </span>
    </a>
  ) : null;

  const boxView = (
    <div
      // In the slot the host already names the bar as its own region, and on a phone the website's
      // bottom sheet is the dialog; a second one inside made screen readers announce it twice.
      role={isModal || inSlot || inSheet ? undefined : isPopup ? "dialog" : "region"}
      aria-label={isModal || inSlot || inSheet ? undefined : words.message}
      dir={design.rtl ? "rtl" : "ltr"}
      lang={design.language}
      data-onsite-box
      style={{
        ...box,
        outline: editing?.selectedId === "layout" ? "2px solid #3b82f6" : undefined,
        outlineOffset: 2,
      }}
      onClick={(event) => {
        if (!editing) return;
        event.stopPropagation();
        editing.onSelect("layout");
      }}
    >
      {close}
      {/* A bar is too slim for a picture. */}
      {mediaView && !isBar ? mediaView : null}
      {contentView ?? <div style={content}>
        {(inSlot && mobile && !expanded ? blocks.filter((block) => block.type === "text" || block.type === "countdown").slice(0, 2) : blocks).map((block) => (
          <Selectable key={block.id} id={block.id} editing={editing} inline={isBar && !mobile}>
            <BlockView block={block} layout={layout} editing={isEditing} onClose={onClose} onCta={onCta} ctx={ctx} inBar={inSlot && !expanded} barWraps={mobile} />
          </Selectable>
        ))}
        {inSlot && mobile && blocks.length > 2 ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={words.message}
            onClick={() => setExpanded((open) => !open)}
            style={{ border: "none", background: "transparent", color: "inherit", cursor: "pointer", width: 32, height: 32, flexShrink: 0, padding: 0 }}
          >
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden style={{ transform: expanded ? "rotate(180deg)" : undefined }}>
              <path d="M5 8l5 5 5-5" />
            </svg>
          </button>
        ) : null}
      </div>}
    </div>
  );

  const placement: CSSProperties = (() => {
    if (isBar) {
      return layout.position === "top" ? { top: 0, left: 0, right: 0 } : { bottom: 0, left: 0, right: 0 };
    }
    if (layout.type === "slide_in") {
      const side = layout.position === "bottom_left" ? { left: 16 } : { right: 16 };
      return { bottom: 16, ...side, width: `min(${layout.width}px, calc(100% - 32px))` };
    }
    return {};
  })();

  if (inSlot || inSheet) {
    return (
      <PaletteContext.Provider value={palette}>
        {inSlot ? <div style={{ position: "relative", width: "100%" }}>{boxView}</div> : boxView}
      </PaletteContext.Provider>
    );
  }

  return (
    <PaletteContext.Provider value={palette}>
      <style>{KEYFRAMES}</style>
      {isModal && Modal ? (
        <Modal label={words.message} onClose={onClose}>
          {popupBackdrop("absolute")}
        </Modal>
      ) : isModal ? (
        <dialog ref={dialogRef} aria-label={words.message} tabIndex={-1} style={MODAL_DIALOG_STYLE}>
          {popupBackdrop("absolute")}
        </dialog>
      ) : isPopup ? (
        popupBackdrop(position)
      ) : (
        <div style={{ position, zIndex: Z_INDEX, ...placement }}>{boxView}</div>
      )}
    </PaletteContext.Provider>
  );

  function popupBackdrop(at: CSSProperties["position"]) {
    return (
        <div
          style={{
            position: at,
            inset: 0,
            zIndex: Z_INDEX,
            display: "flex",
            alignItems: layout.position === "top" ? "flex-start" : layout.position === "bottom" ? "flex-end" : "center",
            justifyContent: "center",
            padding: 16,
            background: hexToRgba(layout.overlayColor, layout.overlayOpacity / 100),
          }}
          onClick={() => {
            if (editing) editing.onSelect(null);
            else if (layout.closeOnOverlay) onClose();
          }}
        >
          <div onClick={(event) => event.stopPropagation()} style={{ display: "contents" }}>
            {boxView}
          </div>
        </div>
    );
  }
}

/** The modal popup's <dialog>: the whole screen, transparent, without the browser's own frame. */
const MODAL_DIALOG_STYLE: CSSProperties = {
  position: "fixed",
  inset: 0,
  width: "100vw",
  height: "100dvh",
  maxWidth: "none",
  maxHeight: "none",
  margin: 0,
  padding: 0,
  border: "none",
  background: "transparent",
  overflow: "hidden",
  outline: "none",
};
