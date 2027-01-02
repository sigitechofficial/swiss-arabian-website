"use client";

import { v2Colour } from "../shared/v2Tokens";
import { useBrandName } from "@/lib/storefront/StorefrontHostProvider";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { SapilLink } from "../../components/shared/SapilLink";
import { V2Deal, useV2PriceTexts } from "../shared/V2Price";
import { useHydrated } from "@/hooks/useHydrated";
import { localizeHref } from "@/lib/i18n/localePath";
import { useLocaleConfig } from "@/lib/i18n/ShopLocaleProvider";
import type { V2Product } from "../home/HomeV2Client";
import { SOCIETY_BASE, SOCIETY_COLLECTION_SLUG, SOCIETY_PRODUCTS, SOCIETY_SET_SLUG } from "./societyData";
import { bottleTones, ownBottleColour } from "../shared/bottleTones";
import { leaveAtTop } from "../shared/leaveAtTop";
import { V2ShopHeader } from "../shop/V2ShopFrame";
import { useV2Chrome } from "../shop/useV2Chrome";
import { V2CollectionPager } from "../shop/V2CollectionPager";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Sapil v2: The Scent Society collection page (Website → Page designs → Collection → Design 2), the design
 * "The Scent Society — Sapil" drawn exactly: the 3D capsule scene (societyScene.js, loaded only here), the
 * captions, the compass, the shop blocks and the closing set. Names, prices and links are ours.
 */
export function SocietyV2Client({ products, children }: { products: Record<string, V2Product>; children?: React.ReactNode }) {
  const t = useSapilCopy();
  const tk = (key: string, values?: Record<string, string | number>) => t(`collectionV2.${key}` as SapilCopyKey, values);
  const priceTexts = useV2PriceTexts(SOCIETY_PRODUCTS.map((s) => products[s.slug]));
  const pathname = usePathname() || "/";
  const localeConfig = useLocaleConfig();
  const href = (path: string) => localizeHref(path, pathname, localeConfig);
  const hydrated = useHydrated();
  const brandName = useBrandName();
  const root = useRef<HTMLDivElement>(null);
  const set = products[SOCIETY_SET_SLUG] ?? null;
  // The v2 header and room footer only where the home page is v2; else the site's own (useV2Chrome).
  const chrome = useV2Chrome();
  const footSlot = hydrated && chrome ? document.getElementById("sapil-v2-footer-slot") : null;

  // The design's product list, in its shape, with our names, prices and links.
  const scenePeople = SOCIETY_PRODUCTS.map((s, i) => {
    const k = s.key;
    const m = (f: string) => tk(`soc_${k}_${f}`);
    const p = products[s.slug];
    const name = p?.name ?? `${m("line1")} ${m("line2")}`;
    const lead = esc(m("lead")).replace("{em}", "<em>").replace("{/em}", "</em>");
    // The room follows the admin's bottle colour; the design's tuned colours while the product has none.
    const tones = bottleTones(ownBottleColour(s.slug, p?.bottleColor));
    return {
      k,
      n: name,
      l1: m("line1"),
      l2: m("line2"),
      fam: m("family"),
      tag: m("tagline"),
      st: m("story"),
      T: m("top"),
      H: m("heart"),
      B: m("base"),
      life: m("life"),
      bg: tones?.room ?? s.bg,
      ac: tones?.accent ?? s.ac,
      c2: tones?.deep ?? s.c2,
      N: [0, 1, 2].map((j) => [m(`note${j}Name`), m(`note${j}Text`)]),
      lead,
      F: [
        [tk("factMood"), m("mood"), m("moodText")],
        [tk("factWorn"), m("worn"), m("wornText")],
        [tk("factFamily"), m("family"), m("familyText")],
        [tk("factConcentration"), tk("edp"), tk("factConcentrationText")],
        [tk("factVolume"), tk("ml"), tk("factVolumeText", { colour: m("colour") })],
        [tk("factSignature"), m("signature"), m("signatureText")],
      ],
      // The product's real address (the live shop's handle on dev and production), else the design's.
      href: href(`/products/${products[s.slug]?.slug ?? s.slug}`),
      priceText: priceTexts[i] ?? "",
      shopLabel: tk("shopLabel", { name }),
    };
  });

  // The scene keeps the list it started with; this shopper's prices (discounts come after the page) are written into it.
  const sceneList = useRef(scenePeople);
  useEffect(() => {
    const flat = (t: string) => t.replace(/\s/g, "").toLowerCase();
    const shown = flat(document.getElementById("yName")?.textContent ?? "");
    sceneList.current.forEach((person, i) => {
      person.priceText = scenePeople[i].priceText;
      // The shop block on screen now: its price is written at once.
      const slot = document.getElementById("yPrice");
      if (slot && shown && shown === flat(person.l1 + person.l2)) slot.textContent = person.priceText;
    });
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    // The 3D scene and three.js load only on this page, after it has painted.
    import("./societyScene.js").then(({ startSociety }) => {
      if (cancelled) return;
      // The scene paints with real colours: each room's tokens are read here (theme.css, --sapil-v2-*).
      sceneList.current.forEach((person) => {
        person.bg = v2Colour(person.bg, el);
        person.ac = v2Colour(person.ac, el);
        person.c2 = v2Colour(person.c2, el);
      });
      stop = startSociety({
        root: el,
        base: SOCIETY_BASE,
        products: sceneList.current,
        copy: {
          edp: tk("edp"),
          ml: tk("ml"),
          tiers: [tk("tierTop"), tk("tierHeart"), tk("tierBase")],
          tierLine: (name: string, tier: number) => tk("tierLine", { name, tier: [tk("tierTop"), tk("tierHeart"), tk("tierBase")][tier] }),
          ring: tk("ring"),
          marquee: tk("marquee"),
          curOpen: tk("curOpen"),
          curView: tk("curView"),
          curOpenArrow: tk("curOpenArrow"),
          curGo: tk("curGo"),
        },
      });
    });
    return () => {
      cancelled = true;
      stop?.();
      leaveAtTop();
    };
    // The scene is built once for the page's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
    <div ref={root} className={`ssoc${chrome ? " sv2-page" : ""}`}>
      <div id="loader">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${SOCIETY_BASE}/logo-white.svg`} alt={brandName} />
          <div className="n">
            {tk("loaderLead")} <span id="ln">0</span>%
          </div>
        </div>
      </div>
      <div id="prog" />
      <div id="atmo">
        <i className="a1" />
        <i className="a2" />
        <i className="a3" />
      </div>
      <div id="marq" />
      <canvas id="gl" />
      <div className="vig" />
      <div className="grain" />
      <div id="cur">
        <svg className="mk" viewBox="0 0 18 30" fill="none" aria-hidden="true">
          <rect x="1.2" y="1.2" width="15.6" height="27.6" rx="7.8" strokeWidth="1.2" />
          <path d="M1.6 11.4h14.8" strokeWidth=".8" />
          <path d="M5 18.5h8M6 21h6" strokeWidth=".6" opacity=".8" />
        </svg>
        <div className="ring">{tk("curOpenArrow")}</div>
        <div className="lbl">{tk("moveHint")}</div>
      </div>

      {/* The one v2 header, always on screen, dark over the room (owner 2026-12-30). */}
      {chrome ? <V2ShopHeader tone="dark" overlay /> : null}

      <div id="inBack">
        <div id="inCap" />
        <div id="inRing" />
      </div>
      <div id="intro">
        <div className="eb" id="inTop">{tk("series")}</div>
        <div id="inBot">
          <div id="inName" />
          <div className="eb" id="inMeta">
            <span id="inIdx" />
            <span className="dot" />
            <span id="inFam" />
            <span className="dot" />
            <span id="inTag" />
          </div>
        </div>
      </div>
      <div id="hint">
        <i />
        {tk("scrollHint")}
      </div>

      <div className="cap" id="cB">
        <div className="eb top">
          <span id="bIdx" />
          <i>{tk("headerTag")}</i>
        </div>
        <h2 id="bName" />
        <div className="tg" id="bTag" />
        <p className="st" id="bStory" />
        <div className="meta" id="bMeta" />
        <div className="ct">
          <a className="btn gold" id="bGo" href="#" data-cur={tk("curShop")}>
            {tk("shopNow")}
          </a>
        </div>
      </div>
      <div id="cNt">
        <div className="eb top" id="nTier" />
        <h2 id="nName" />
        <p className="ds" id="nDesc" />
        <p className="all" id="nAll" />
        <div className="src">{tk("noteSource")}</div>
      </div>
      <nav id="rail" aria-label={tk("railLabel")} />
      <div id="ring" />
      <div id="cmpL">
        <div className="eb">{tk("compassTitle")}</div>
        <div className="lead" id="cLead" />
        <div className="k">
          <span id="cK" />
          <i id="cI" />
        </div>
        <div className="v" id="cV" />
        <div className="d" id="cD" />
        <div className="dots" id="cDots" />
      </div>
      <div id="buyB">
        <div className="bx">
          <div className="eb">{tk("edpMl")}</div>
          <h2 id="yName" />
          <p className="bl" id="yTag" />
          <div className="pyr2">
            <div><span>{tk("tierTop")}</span><p id="yT" /></div>
            <div><span>{tk("tierHeart")}</span><p id="yH" /></div>
            <div><span>{tk("tierBase")}</span><p id="yB" /></div>
          </div>
          <div className="ct">
            <span className="price" id="yPrice" />
            <a className="btn gold" id="yGo" data-cur={tk("curShop")} href="#">
              <span>{tk("shopNow")}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Inside the shop frame's <main>: one main area per page. */}
      <div className="sStory">
        <section id="introScroll" aria-hidden="true" />
        <section id="scene" aria-label={tk("sceneLabel")} />
        <section id="join">
          <div className="eight" id="eight">
            {SOCIETY_PRODUCTS.map((s) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={s.key} src={`${SOCIETY_BASE}/b-${s.key}.webp`} alt="" loading="lazy" />
            ))}
          </div>
          <h2>{tk("joinTitle")}</h2>
          <p>{tk("joinText")}</p>
          <V2Deal product={set} line={(price) => tk("joinDeal", { price })} save={(percent) => tk("joinSave", { percent })} />
          <div className="ctas">
            <SapilLink className="btn" data-cur={tk("curShop")} href={`/products/${set?.slug ?? SOCIETY_SET_SLUG}`}>
              <span>{tk("joinShopSet")}</span>
            </SapilLink>
            <SapilLink className="btn o" data-cur={tk("curHome")} href="/">
              <span>{tk("joinHome")}</span>
            </SapilLink>
          </div>
          <V2CollectionPager slug={SOCIETY_COLLECTION_SLUG} className="dark" />
        </section>
      </div>
      <button id="toTop" type="button" aria-label={tk("backToTop")} onClick={() => (window as unknown as { goTop?: () => void }).goTop?.()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        <span>{tk("top")}</span>
      </button>
      {footSlot
        ? createPortal(
            <div className="ssoc ssoc-tail">
              <footer>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${SOCIETY_BASE}/logo-white.svg`} alt={brandName} />
                <span>{tk("footerLine")}</span>
                <span>{tk("edpMl")}</span>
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
