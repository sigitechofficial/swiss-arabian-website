import { Fragment, type ReactNode } from "react";
import { ContentText } from "@/lib/i18n/ContentLanguage";
import { SECTION_PAD, Serif, cx } from "../../ui";
import type { TextPart } from "./cmsSections";

/** Text with its emphasised part in the serif accent (upright: owner 2026-12-30, no italics) (v9 `.serif`). */
export function PartsText({ parts, serifClassName }: { parts: TextPart[]; serifClassName?: string }) {
  return (
    <>
      {parts.map((p, i) =>
        p.emphasis ? (
          <Serif key={i} className={serifClassName}>
            {p.text}
          </Serif>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

/**
 * A CMS heading: plain parts as bare text (as SectionHead writes its title), the
 * emphasised part in the serif accent.
 */
export function TitleParts({ parts }: { parts: TextPart[] }) {
  return (
    <>
      {parts.map((p, i) => (p.emphasis ? <Serif key={i}>{p.text}</Serif> : <Fragment key={i}>{p.text}</Fragment>))}
    </>
  );
}

/**
 * SectionHead `title` + `accent` for a CMS title (its emphasis in the serif accent),
 * else the built-in title and accent, so with no CMS title the markup is unchanged.
 */
export function sectionTitleProps(parts: TextPart[] | undefined, title: ReactNode, accent: ReactNode): { title: ReactNode; accent?: ReactNode } {
  // CMS-written parts: their own language inside a fallback block (B18-1); the shop defaults are not.
  return parts?.length ? { title: <ContentText><TitleParts parts={parts} /></ContentText> } : { title, accent };
}

/** One vertical rhythm for every home section (desktop / tablet / phone): the shared section padding. */
export const HOME_SECTION_PAD = SECTION_PAD;

export function HomeSection({
  id,
  band,
  className,
  children,
  label,
  labelledBy,
}: {
  id?: string;
  /** white background (v9 `.band`) */
  band?: boolean;
  className?: string;
  children: ReactNode;
  label?: string;
  labelledBy?: string;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      aria-labelledby={labelledBy}
      className={cx(HOME_SECTION_PAD, "scroll-mt-[88px]", band && "bg-sapil-white", className)}
    >
      {children}
    </section>
  );
}
