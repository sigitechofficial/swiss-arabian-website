"use client";

import { useId, useState, type ReactNode } from "react";
import { titleWords } from "@/lib/i18n/wordCase";
import { footerColTitle, footerColTitleCaps, footerFold, footerFoldBody, footerFoldBodyOpen, footerFoldButton, footerFoldSign } from "@/styles/siteChrome";

/**
 * One group of footer links. Laptops and tablets: a heading with its links. Phones: a line that opens
 * its links, closed at first, so the footer is short (Swiss Arabian, 2026-12-26). The links are in the
 * page either way, for search engines; closed, they are out of the keyboard's way too.
 */
export function FooterSection({ heading, children }: { heading: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  // Staff type some headings in capitals ("SHOP"): shown like every other heading.
  const title = titleWords(heading);
  return (
    <section className={footerFold} aria-label={title}>
      <p className={`${footerColTitle} ${footerColTitleCaps} max-[767px]:hidden`}>{title}</p>
      <button
        type="button"
        className={footerFoldButton}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((was) => !was)}
      >
        <span>{title}</span>
        <svg className={`${footerFoldSign} ${open ? "rotate-180" : ""}`} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="m3.5 6 4.5 4.5L12.5 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div id={id} className={open ? footerFoldBodyOpen : footerFoldBody}>
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </section>
  );
}
