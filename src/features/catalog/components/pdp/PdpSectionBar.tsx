"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { sectionBar, sectionBarAway, sectionBarLink, sectionBarList, sectionBarOpen } from "@/styles/pdpChrome";
import { headerBottom, siteHeader, useStickyUnderHeader } from "../catalog/useStickyUnderHeader";

/** The page's sections in their order on it, each by the id on the page that marks it. */
const SECTIONS = [
  { id: "product-name", label: "pdp.sections.overview" },
  { id: "composition-heading", label: "pdp.sections.composition" },
  { id: "pdp-reviews", label: "pdp.sections.reviews" },
  { id: "companion-heading", label: "pdp.sections.pairs" },
  { id: "recently-viewed-heading", label: "pdp.sections.recent" },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

/** A section counts as reached once its top is this near the bar. */
const REACH_PX = 60;
/** Where the browser sends no `scrollend`, a tapped word is held this long. */
const TAP_HOLD_MS = 1200;

const sectionOf = (id: string) => {
  const mark = document.getElementById(id);
  return mark?.closest("section") ?? mark;
};

/**
 * Phones: the product page's sections in one row (owner, 2026-12-28). It takes no place in the page: it
 * shows under the header once the buying part has passed, and goes when that is back. Only sections that are on the page are named: the pairs and
 * the recently viewed arrive later, or never. A press goes there; the section being read is underlined.
 */
export function PdpSectionBar({ hasReviews }: { hasReviews: boolean }) {
  const t = useShopCopy();
  const bar = useStickyUnderHeader<HTMLElement>();
  const list = useRef<HTMLUListElement>(null);
  const buyingEnd = useRef<HTMLSpanElement>(null);
  const tapped = useRef(false);
  const [passed, setPassed] = useState(false);
  const [found, setFound] = useState<SectionId[]>([]);
  const [current, setCurrent] = useState<SectionId>("product-name");
  const shown = SECTIONS.filter(({ id }) => found.includes(id) && (id !== "pdp-reviews" || hasReviews));
  const ids = shown.map(({ id }) => id).join(" ");

  // Which sections the page has now.
  useEffect(() => {
    const page = bar.current?.parentElement;
    if (!page) return;
    const look = () => {
      const now = SECTIONS.map(({ id }) => id).filter((id) => document.getElementById(id));
      setFound((before) => (before.join() === now.join() ? before : now));
    };
    look();
    const arrivals = new MutationObserver(look);
    arrivals.observe(page, { childList: true, subtree: true });
    return () => arrivals.disconnect();
  }, [bar]);

  // The section being read: the last one whose top has reached the bar.
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const place = bar.current?.getBoundingClientRect();
      const end = buyingEnd.current?.getBoundingClientRect().top;
      if (!place || end == null) return;
      // The bar covers the last of the buying part only, never the section after it.
      setPassed(end <= place.bottom + 1);
      if (tapped.current) return;
      const reached = (ids.split(" ") as SectionId[]).filter(
        (id) => (sectionOf(id)?.getBoundingClientRect().top ?? Infinity) <= place.bottom + REACH_PX,
      );
      setCurrent(reached.at(-1) ?? "product-name");
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(read);
    };
    const release = () => {
      tapped.current = false;
      schedule();
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("scrollend", release);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("scrollend", release);
    };
  }, [bar, ids]);

  // Its word stays in view when the row is longer than the screen.
  useEffect(() => {
    const row = list.current;
    const word = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !word) return;
    const from = row.getBoundingClientRect();
    const at = word.getBoundingClientRect();
    row.scrollBy?.({ left: at.left + at.width / 2 - (from.left + from.width / 2), behavior: "smooth" });
  }, [current, ids]);

  const go = (event: MouseEvent, id: SectionId) => {
    const section = sectionOf(id);
    const header = siteHeader();
    if (!section || !bar.current) return;
    event.preventDefault();
    const top = section.getBoundingClientRect().top;
    // The header stays as it is, shown or away: only the shopper's own scrolling moves it.
    const above = header ? headerBottom(header) : 0;
    tapped.current = true;
    setCurrent(id);
    window.setTimeout(() => {
      tapped.current = false;
    }, TAP_HOLD_MS);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: id === "product-name" ? 0 : window.scrollY + top - above - bar.current.offsetHeight,
      behavior: still ? "auto" : "smooth",
    });
  };

  // The name alone is no choice.
  const open = passed && shown.length > 1;
  return (
    <>
    <span ref={buyingEnd} className="block" aria-hidden="true" />
    <nav ref={bar} className={`${sectionBar} ${open ? sectionBarOpen : sectionBarAway}`} aria-label={t("pdp.sections.label")}>
      <ul ref={list} className={sectionBarList} role="list">
        {shown.map(({ id, label }) => (
          <li key={id}>
            <a className={sectionBarLink} href={`#${id}`} aria-current={id === current ? "true" : undefined} onClick={(event) => go(event, id)}>
              {t(label)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
    </>
  );
}
