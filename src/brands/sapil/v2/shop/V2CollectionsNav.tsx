"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { useV2Collections } from "./useV2Collections";

/**
 * The v2 header's shop links: a Collections menu (the market's header menu, Website → Navigation) and Shop all.
 * Drawn inside a v2 header's <nav>; the panel hangs from the header (v2Shop.css `.v2cm`), opened by hover or
 * click, closed by Escape, a click outside or a new page.
 */
export function V2CollectionsNav({ tone = "light" }: { tone?: "light" | "dark" }) {
  const t = useSapilCopy();
  const links = useV2Collections();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState(pathname);
  if (path !== pathname) {
    setPath(pathname);
    setOpen(false);
  }
  const panelId = useId();
  const box = useRef<HTMLSpanElement>(null);
  const leave = useRef<number | null>(null);
  // A mouse that hovered the button has already opened the menu: its click keeps it open.
  const byHover = useRef(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    addEventListener("keydown", onKey);
    addEventListener("pointerdown", onDown);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const enter = () => {
    if (leave.current) clearTimeout(leave.current);
    if (!open) byHover.current = true;
    setOpen(true);
  };
  const out = () => {
    byHover.current = false;
    leave.current = window.setTimeout(() => setOpen(false), 180);
  };

  return (
    <>
      <span ref={box} className="v2cm-box" onPointerEnter={(e) => e.pointerType === "mouse" && enter()} onPointerLeave={(e) => e.pointerType === "mouse" && out()}>
        <button type="button" className={`v2cm-btn${open ? " on" : ""}`} aria-expanded={open} aria-controls={panelId} onClick={() => {
            if (byHover.current) byHover.current = false;
            else setOpen((o) => !o);
          }}>
          {t("shopV2.navCollections")}
          <svg viewBox="0 0 10 10" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="m2 3.5 3 3 3-3" /></svg>
        </button>
        <div id={panelId} className={`v2cm ${tone}${open ? " on" : ""}`} hidden={!open}>
          <ul>
            {links.map((l) => (
              <li key={l.id}>
                <SapilLink href={l.href}>{l.label}</SapilLink>
              </li>
            ))}
          </ul>
          <SapilLink className="v2cm-all" href="/collections">{t("shopV2.allCollections")}</SapilLink>
        </div>
      </span>
      <SapilLink href="/products">{t("shopV2.navShopAll")}</SapilLink>
    </>
  );
}
