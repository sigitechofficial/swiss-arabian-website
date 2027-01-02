"use client";

import { v2Colour, v2Var } from "../shared/v2Tokens";
import { attachScrollStops } from "../shared/scrollStops";
import { leaveAtTop } from "../shared/leaveAtTop";
import { useBrandName } from "@/lib/storefront/StorefrontHostProvider";
import { useEffect, useRef, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { MediaImage } from "@/components/ui/MediaImage";
import { bottleTones } from "../shared/bottleTones";
import type { CatalogCollection, ProductListResult } from "@/features/catalog/api/catalog.service";
import type { ProductSummary } from "@/features/catalog/types/product";
import { stripHtml } from "@/features/catalog/utils/stripHtml";
import { useHydrated } from "@/hooks/useHydrated";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { SapilLink } from "../../components/shared/SapilLink";
import { V2Price } from "../shared/V2Price";
import { V2ShopHeader } from "../shop/V2ShopFrame";
import { useV2Chrome } from "../shop/useV2Chrome";
import { V2CollectionPager } from "../shop/V2CollectionPager";
import { SOCIETY_BASE } from "./societyData";

/** The story shows the first eight; a longer collection continues in its full listing below. */
export const STORY_MAX = 8;

/** A bottle without a colour in the admin: the room's own colours (tokens, read when the page paints). */
const FALLBACK = { bg: v2Var("room-fallback"), ac: v2Var("room-accent") };

/** A bottle colour as the room it is shown in: a deep shade for the page, a light one for the accent. */
export function roomColours(hex: string | null | undefined): { bg: string; ac: string } {
  const t = bottleTones(hex);
  return t ? { bg: t.room, ac: t.accent } : FALLBACK;
}

/**
 * A bottle's colour read from its own photo, for a product the admin has not given one (owner 2027-01-02: the
 * Scent Society's colour per bottle on every collection). The photo is drawn small and its coloured pixels are
 * averaged, weighted by how vivid they are; white backdrops, near-black and grey are left out. Null when the
 * photo has too little colour to name one (a clear or black bottle keeps the room's own colours).
 */
export function colourOfPhoto(img: HTMLImageElement): string | null {
  try {
    const size = 48;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    if (!g || !img.naturalWidth) return null;
    g.drawImage(img, 0, 0, size, size);
    const px = g.getImageData(0, 0, size, size).data;
    let r = 0, gr = 0, b = 0, w = 0;
    for (let k = 0; k < px.length; k += 4) {
      if (px[k + 3] < 200) continue;
      const max = Math.max(px[k], px[k + 1], px[k + 2]);
      const min = Math.min(px[k], px[k + 1], px[k + 2]);
      const sat = max === 0 ? 0 : (max - min) / max;
      if (max > 240 && sat < 0.12) continue; // white backdrop
      if (max < 35 || sat < 0.18) continue; // near black, grey
      const weight = sat * sat;
      r += px[k] * weight;
      gr += px[k + 1] * weight;
      b += px[k + 2] * weight;
      w += weight;
    }
    if (w < 8) return null;
    const hex = (v: number) => Math.round(v / w).toString(16).padStart(2, "0");
    return `#${hex(r)}${hex(gr)}${hex(b)}`;
  } catch {
    return null;
  }
}

/**
 * Sapil v2 collection page (Website → Page designs → Collection → Design 2) for every collection but The
 * Scent Society: that page's dark room, colour per bottle and scroll story (owner 2026-12-30, "others
 * adapted"), drawn flat with each product's own bottle photo and our catalogue's words. A collection of
 * more than eight continues in `children` (its full listing, with filters and pages).
 */
export function CollectionV2Client({
  collection,
  listing,
  children,
}: {
  collection: CatalogCollection | null;
  listing: ProductListResult | null;
  children?: React.ReactNode;
}) {
  const t = useSapilCopy();
  const tk = (key: string, values?: Record<string, string | number>) => t(`collectionV2.${key}` as SapilCopyKey, values);
  const hydrated = useHydrated();
  const brandName = useBrandName();
  const root = useRef<HTMLDivElement>(null);
  const products = (listing?.products ?? []).filter((p) => p.imageUrl);
  const story = products.slice(0, STORY_MAX);
  // The story draws every bottle of the collection: the listing below then leaves out its grid (it would only repeat
  // them), so the closing screen does not announce "the full collection" under it.
  const showsAll = story.length > 0 && story.length >= (listing?.pagination?.total ?? listing?.products.length ?? 0);
  const listingFollows = Boolean(children) && !showsAll;
  const name = collection?.heading || collection?.name || "";
  const first = roomColours(story[0]?.bottleColor);

  useEffect(() => {
    const el = root.current;
    if (!el || !story.length) return;
    gsap.registerPlugin(ScrollTrigger);
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = RM ? null : new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false });
    const raf = (time: number) => lenis?.raf(time * 1000);
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(raf);
    }
    // Snap and hold (owner 2027-01-02, "it scrolls too quickly"): one flick = one bottle; touch screens snap with CSS.
    const stopsOff = lenis
      ? attachScrollStops(lenis, () => Array.from(el.querySelectorAll<HTMLElement>(".cCh"), (ch) => ch.getBoundingClientRect().top + window.scrollY), { snapWithin: 0.45 })
      : () => {};
    const marq = el.querySelector<HTMLElement>(".cMarq");
    const ctx = gsap.context(() => {
      // The intro rises in with CSS from the first paint (collectionV2.css): no flash before the script runs.
      const chapters = gsap.utils.toArray<HTMLElement>(".cCh");
      chapters.forEach((ch, i) => {
        // No colour in the admin: the room takes the bottle's own colour from its photo (the Society's touch).
        if (!ch.dataset.set) {
          const pic = ch.querySelector<HTMLImageElement>(".cBottle img");
          const read = () => {
            const hex = pic ? colourOfPhoto(pic) : null;
            if (!hex) return;
            const room = roomColours(hex);
            ch.dataset.bg = room.bg;
            ch.dataset.ac = room.ac;
            if (i === 0) gsap.to(el, { "--bg": v2Colour(room.bg, el), "--ac": v2Colour(room.ac, el), duration: 0.9, overwrite: "auto" });
          };
          if (pic?.complete) read();
          else pic?.addEventListener("load", read, { once: true });
        }
        // The Society's slow turn: each bottle swings round into place as its room arrives.
        const turn = RM
          ? null
          : gsap.fromTo(
              ch.querySelector(".cBottle img"),
              { rotationY: -38, scale: 0.9, opacity: 0.5, transformPerspective: 900 },
              // Once still, the photo drops its 3D transform: Safari keeps a transformed layer soft (owner: "blurred").
              { rotationY: 0, scale: 1, opacity: 1, duration: 1.3, ease: "power3.out", paused: true, clearProps: "transform,opacity" },
            );
        const paint = () => {
          turn?.restart();
          gsap.to(el, { "--bg": v2Colour(ch.dataset.bg ?? "", el), "--ac": v2Colour(ch.dataset.ac ?? "", el), duration: 0.9, ease: "power2.out", overwrite: "auto" });
          if (marq) marq.textContent = `${ch.dataset.name ?? ""} · `.repeat(4);
          el.querySelectorAll(".cRail a").forEach((a, j) => a.classList.toggle("on", j === i));
        };
        ScrollTrigger.create({ trigger: ch, start: "top 55%", end: "bottom 45%", onEnter: paint, onEnterBack: paint });
        if (RM) return;
        gsap.fromTo(ch.querySelector(".cBottle"), { yPercent: 14, rotate: -4 }, { yPercent: -14, rotate: 3, ease: "none", scrollTrigger: { trigger: ch, start: "top bottom", end: "bottom top", scrub: 1 } });
        gsap.from(ch.querySelectorAll(".cCap > *"), { y: 36, opacity: 0, stagger: 0.07, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ch, start: "top 62%" } });
        gsap.fromTo(ch.querySelector(".cHalo"), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, ease: "none", scrollTrigger: { trigger: ch, start: "top 80%", end: "top 20%", scrub: 1 } });
      });
      // The rail shows while the chapters are on screen (the design's rail is the scene's only).
      const rail = el.querySelector(".cRail");
      if (rail && chapters.length) {
        ScrollTrigger.create({
          trigger: chapters[0],
          endTrigger: chapters[chapters.length - 1],
          start: "top 60%",
          end: "bottom 40%",
          toggleClass: { targets: rail, className: "on" },
        });
      }
      ScrollTrigger.create({
        trigger: ".cIntro",
        start: "top top",
        end: "bottom top",
        onEnterBack: () => {
          gsap.to(el, { "--bg": v2Colour(first.bg, el), "--ac": v2Colour(first.ac, el), duration: 0.9, overwrite: "auto" });
          if (marq) marq.textContent = `${name} · `.repeat(4);
        },
      });
    }, el);
    return () => {
      ctx.revert();
      stopsOff();
      if (lenis) {
        gsap.ticker.remove(raf);
        lenis.destroy();
      }
      leaveAtTop();
    };
    // The page's story is built once for the listing it was given.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const familyNames = (p: ProductSummary) =>
    (p.fragranceFamilyCodes ?? [])
      .filter((c) => ["fresh", "fruity", "floral", "woody", "gourmand", "sweet", "oud"].includes(c))
      .map((c) => tk(`colFamily_${c}`));
  const pad = (n: number) => String(n).padStart(2, "0");
  // The v2 header and room footer only where the home page is v2; else the site's own (useV2Chrome).
  const chrome = useV2Chrome();
  const footSlot = hydrated && chrome ? document.getElementById("sapil-v2-footer-slot") : null;

  return (
    <>
    <div ref={root} className={`ssoc scol${chrome ? " sv2-page" : ""}`} style={{ "--bg": first.bg, "--ac": first.ac } as CSSProperties}>
      <div id="atmo" aria-hidden="true">
        <i className="a1" />
        <i className="a2" />
        <i className="a3" />
      </div>
      <div className="cMarq" aria-hidden="true">{`${name} · `.repeat(4)}</div>
      <div className="vig" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      {/* The one v2 header, always on screen, dark over the room (owner 2026-12-30). */}
      {chrome ? <V2ShopHeader tone="dark" overlay /> : null}

      <section className="cIntro">
        <div className="cIn">
          <div className="eb">{tk("colSeries")}</div>
          <h1>{name}</h1>
          {collection?.description ? <p className="st">{stripHtml(collection.description)}</p> : null}
        </div>
        <div className="cRow" aria-hidden="true" style={{ "--n": Math.max(story.length, 3) } as CSSProperties}>
          {story.map((p, i) => (
            <MediaImage key={p.id} src={p.imageUrl!} alt="" width={300} height={450} sizes="(max-width: 760px) 24vh, 240px" priority={i < 4} />
          ))}
        </div>
        <div className="cHint">
          <i />
          {tk("colScrollHint")}
        </div>
      </section>

      {story.length > 1 ? (
        <nav className="cRail" aria-label={tk("railLabel")}>
          {story.map((p, i) => (
            <a key={p.id} href={`#c-${p.slug}`} onClick={(e) => { e.preventDefault(); document.getElementById(`c-${p.slug}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>
              <em>{p.title}</em>
              <span>{pad(i + 1)}</span>
            </a>
          ))}
        </nav>
      ) : null}

      {/* Inside the shop frame's <main>: one main area per page. */}
      <div className="cStory">
        {story.map((p, i) => {
          const room = roomColours(p.bottleColor);
          const fams = familyNames(p);
          const conc = p.concentration === "extrait" ? tk("colExtrait") : p.concentration === "edp" ? tk("edp") : null;
          const meta = [...fams, conc, p.formatLabel].filter(Boolean) as string[];
          const soldOut = p.isSellable === false || p.inStock === false;
          return (
            <article key={p.id} id={`c-${p.slug}`} className="cCh" data-bg={room.bg} data-ac={room.ac} data-set={p.bottleColor ? "1" : undefined} data-name={p.title}>
              <div className="cCap">
                <div className="eb top">
                  <span>{tk("colIndex", { index: pad(i + 1), total: pad(story.length) })}</span>
                  <i>{name}</i>
                </div>
                <h2>{p.title}</h2>
                {p.subtitle ? <div className="tg">{p.subtitle}</div> : null}
                {"description" in p && typeof p.description === "string" && p.description && p.description !== p.subtitle ? (
                  <p className="st">{p.description}</p>
                ) : null}
                {meta.length ? (
                  <div className="meta">
                    {meta.map((m) => (
                      <span key={m}>{m}</span>
                    ))}
                  </div>
                ) : null}
                <div className="ct">
                  <V2Price product={p} />
                  <SapilLink className="btn gold" href={`/products/${p.slug}`} aria-label={tk("shopLabel", { name: p.title })}>
                    {soldOut ? tk("colSoldOut") : tk("shopNow")}
                  </SapilLink>
                </div>
              </div>
              <div className="cPic">
                <i className="cHalo" aria-hidden="true" />
                <SapilLink href={`/products/${p.slug}`} tabIndex={-1} aria-hidden="true" className="cBottle">
                  {/* The bottle is as tall as its stage and as wide (the photos are square): the browser is told its height,
                      so a phone or laptop with a sharp screen loads a photo sharp enough (owner 2027-01-02: "blurred"). */}
                  <MediaImage src={p.imageUrl!} alt={p.title} width={1000} height={1000} quality={90} sizes="(max-width: 760px) 46vh, (max-width: 1100px) 50vh, 78vh" />
                </SapilLink>
              </div>
            </article>
          );
        })}

        <section className="cEnd">
          <div className="eight" aria-hidden="true" style={{ "--n": Math.max(story.length, 3) } as CSSProperties}>
            {story.map((p) => (
              <MediaImage key={p.id} src={p.imageUrl!} alt="" width={300} height={300} sizes="(max-width: 760px) 24vh, 240px" />
            ))}
          </div>
          <h2>{listingFollows ? tk("colAllTitle") : name}</h2>
          <p>{tk("colEndText", { name })}</p>
          {!listingFollows ? (
            <div className="ctas">
              <SapilLink className="btn o" href="/">
                <span>{tk("joinHome")}</span>
              </SapilLink>
            </div>
          ) : null}
          {collection?.slug ? <V2CollectionPager slug={collection.slug} className="dark" /> : null}
        </section>
      </div>


      {footSlot
        ? createPortal(
            <div className="ssoc ssoc-tail" style={{ "--bg": first.bg } as CSSProperties}>
              <footer>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${SOCIETY_BASE}/logo-white.svg`} alt={brandName} />
                <span>{name}</span>
              </footer>
            </div>,
            footSlot,
          )
        : null}
    </div>
      {children ? <div className="sv2-after sv2-list">{children}</div> : null}
    </>
  );
}
