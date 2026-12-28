import { Fragment, type ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import { SAPIL_PROSE } from "../content/prose";
import type { PolicyCare } from "./policyCare";

/**
 * The shared parts of Sapil's v2 policy pages (design "Sapil policy pages redesign", owner
 * 2026-12-24): the drawn bottle, the help band above the footer, the tick and the fold. Words:
 * `messages/<lang>/policies.json`. Styles: `brands/sapil/policies-v2.css`; colours: `theme.css`
 * (--sapil-pol-*).
 */

export type PolicyTone = "sky" | "pink" | "mint" | "lilac";

/** A message with `{name}` parts filled by elements (a link inside a sentence). Server-safe. */
export function richMessage(template: string, parts: Record<string, ReactNode>): ReactNode {
  return template
    .split(/\{(\w+)\}/g)
    .map((piece, index) => (index % 2 === 1 && piece in parts ? <Fragment key={index}>{parts[piece]}</Fragment> : piece));
}

/** A heading in the design's two voices: its words, then the italic accent (on a new line when `broken`). */
export function TwoVoice({ title, accent, broken = false }: { title: string; accent: string; broken?: boolean }) {
  return (
    <>
      {title}
      {broken ? <br /> : " "}
      <em>{accent}</em>
    </>
  );
}

/** The design's bottle: cap, body, shine and shadow in the page's tone, with a mark on its body. */
export function PolicyBottle({
  tone,
  mark,
  className,
  hub = false,
}: {
  tone: PolicyTone;
  mark: { kind: "number"; value: string; label?: string } | { kind: "lock" } | { kind: "section" };
  className?: string;
  /** The hub's cards use the lighter body blue (the design's hub, shipping only). */
  hub?: boolean;
}) {
  const v = (part: string) => `var(--sapil-pol-${tone}-${part})`;
  const body = tone === "sky" && hub ? "var(--sapil-pol-sky-body-2)" : v("body");
  const long = mark.kind === "number" && mark.value.length > 2;
  return (
    <svg aria-hidden="true" viewBox="0 0 200 260" className={className}>
      <ellipse cx="100" cy="246" rx="60" ry="8" fill={v("shadow")} />
      <path d="M40 98a60 78 0 0 1 120 0z" fill={v("cap")} />
      <path d="M40 104h120v72a60 66 0 0 1-120 0z" fill={body} />
      <path d="M54 90a46 58 0 0 1 26-50" fill="none" stroke={v("shine")} strokeWidth="6" strokeLinecap="round" />
      {mark.kind === "lock" ? (
        <>
          <circle cx="100" cy="150" r="14" fill="var(--sapil-white)" />
          <path d="M94 156h12l6 36H88z" fill="var(--sapil-white)" />
        </>
      ) : mark.kind === "section" ? (
        <text x="100" y="178" textAnchor="middle" fontFamily="var(--sapil-serif)" fontSize="62" fill="var(--sapil-white)">
          §
        </text>
      ) : (
        <>
          <text
            x="100"
            y={mark.label ? (long ? 168 : 176) : long ? 172 : 180}
            textAnchor="middle"
            fontFamily="var(--sapil-serif)"
            fontSize={long ? 46 : 68}
            fill="var(--sapil-white)"
          >
            {mark.value}
          </text>
          {mark.label ? (
            <text
              x="100"
              y={long ? 194 : 200}
              textAnchor="middle"
              fontFamily="var(--sapil-sans)"
              fontSize="14"
              fontWeight="500"
              fill="var(--sapil-white)"
            >
              {mark.label}
            </text>
          ) : null}
        </>
      )}
    </svg>
  );
}

/** The design's blue tick (checklists). */
export function PolicyTick() {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--sapil-accent)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

/** A heading on one side and its questions on the other (Exchanges, Refunds, Good to know …). */
export function PolicyQuestions({ id, title, items }: { id?: string; title: ReactNode; items: Array<{ q: string; a: ReactNode }> }) {
  return (
    <section id={id} className="sp2-qa">
      <h2 className="sp2-h2 sp2-h2--36">{title}</h2>
      <div className="sp2-qa__list">
        {items.map((item, i) => (
          <details key={item.q} className="sp2-fold" open={i === 0}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** "Still not sure? Talk to us." above the footer (the design's shared help band). */
export function PolicyHelpBand({ t, care }: { t: SapilTranslator; care: PolicyCare }) {
  return (
    <div className="sp2-help-wrap">
      <section className="sp2-help" aria-labelledby="sp2-help-title">
        <div>
          <h2 id="sp2-help-title" className="sp2-h2 sp2-h2--40">
            <TwoVoice title={t("policies.helpTitle")} accent={t("policies.helpAccent")} />
          </h2>
          <p>{care.hours}</p>
        </div>
        <div className="sp2-actions">
          <a href={care.phoneUrl} className="sp2-btn sp2-btn--blue">
            {t("policies.helpCall", { phone: care.phone })}
          </a>
          <a href={care.emailUrl} className="sp2-btn sp2-btn--white">
            {t("policies.helpEmail")}
          </a>
        </div>
      </section>
    </div>
  );
}

/**
 * The policy's own text (Pages & policies), never left out of a page (Design 2 keeps every piece of
 * content Design 1 shows): folded under the page's own words.
 */
export function PolicyFullText({ label, html }: { label: string; html: string }) {
  if (!html.trim()) return null;
  return (
    <details className="sp2-full">
      <summary>{label}</summary>
      <div className={`sp2-full__body ${SAPIL_PROSE}`} dangerouslySetInnerHTML={{ __html: html }} />
    </details>
  );
}

/** A link inside the site (locale kept), or a plain anchor for #, tel: and mailto:. */
export function PolicyLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (/^(#|tel:|mailto:|https?:)/.test(href)) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <LocaleLink href={href} className={className}>
      {children}
    </LocaleLink>
  );
}
