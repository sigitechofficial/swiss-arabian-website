"use client";

import { useId, useState } from "react";
import { useSapilCopy } from "../../i18n/SapilCopy";

export type PdpDescriptionClasses = {
  root?: string;
  /** the heading around the button (its type: the button takes it over) */
  heading?: string;
  /** the heading's button: "Description" and the arrow */
  toggle: string;
  /** the arrow; turned by `[aria-expanded=true]` on the button */
  arrow: string;
  /** the text, shown when open */
  text: string;
};

/** Design 1's look: a row as the "Fragrance notes" heading, the arrow at its end. */
export const SAPIL_DESCRIPTION_CLASSES: PdpDescriptionClasses = {
  root: "mt-[12px] border-y border-sapil-line",
  // The same heading as "Fragrance notes" (owner 2027-01-01); the button only inherits it.
  heading: "m-0 font-sapil-sans font-[500] text-[15px] leading-normal",
  toggle:
    "group flex w-full items-center justify-between gap-[12px] py-[14px] px-0 bg-transparent border-0 cursor-pointer text-start [font:inherit] text-sapil-ink",
  arrow: "w-[18px] h-[18px] shrink-0 transition-transform duration-300 group-aria-expanded:rotate-180",
  text: "m-0 pb-[16px] text-[14px] leading-[1.6] text-sapil-ink-2 max-w-[60ch] whitespace-pre-line",
};

/**
 * The product's description below Add to bag, folded: only its heading and an arrow show, and the arrow opens it
 * (owner 2027-01-01: not even two lines by default). The text stays in the page's HTML for search engines.
 * Both page designs use it, each with its own classes.
 */
export function PdpDescription({ text, classes = SAPIL_DESCRIPTION_CLASSES }: { text: string; classes?: PdpDescriptionClasses }) {
  const t = useSapilCopy();
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <section data-sapil="description" className={classes.root}>
      <h2 className={classes.heading ?? "m-0"}>
        <button type="button" className={classes.toggle} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {t("product.description")}
          <svg className={classes.arrow} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </h2>
      <p id={id} hidden={!open} className={classes.text}>
        {text}
      </p>
    </section>
  );
}
