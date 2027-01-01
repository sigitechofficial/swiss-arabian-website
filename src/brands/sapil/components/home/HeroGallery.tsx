"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import { canBuyNow } from "@/features/catalog/utils/productPrice";
import { MediaImage } from "@/components/ui/MediaImage";
import { useAddToCart } from "@/features/cart";
import { SapilShopperPrice } from "../shared/SapilShopperPrice";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { ContentText } from "@/lib/i18n/ContentLanguage";
import { Button, cx } from "../../ui";
import { CheckIcon, PlusIcon } from "../shared/icons";
import { SapilLink } from "../shared/SapilLink";
import type { HeroGallery as HeroGalleryData } from "./cmsSections";
import { PartsText } from "./HomeParts";
import { useMediaQuery } from "@/hooks/useMediaQuery";

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduce;
}

/* .d-intro start padding: the page gutter, aligned with the 1440px wrap on wide screens. The hero is the one
   exception to the 5% side spacing (owner 2027-01-01): it runs the full width of the screen. */
const INTRO_START = "min(clamp(28px,3.4vw,56px),max(var(--sapil-gut),calc((100vw - var(--sapil-wrap))/2 + var(--sapil-gut))))";
const RISE = "animate-sapil-rise";

/**
 * Hero layout 1, the gallery "doors" (v9 `.entrance`): intro on the start side,
 * one door per room (a collection and its piece on show). One door is open at a
 * time; they advance on their own until reduced motion or hover/focus pauses them.
 */
export function HeroGallery({ hero }: { hero: HeroGalleryData }) {
  const t = useSapilCopy();
  // "AED" in English (v9), the language's own sign elsewhere ("د.إ." in Arabic).
  const reduce = useReducedMotion();
  const { addToCart } = useAddToCart();
  const baseId = useId();
  const [open, setOpen] = useState(hero.initialRoom);
  const [added, setAdded] = useState<string | null>(null);
  // Phones (owner 2026-12-30): every room is open, stacked; each sticks under the header while the next
  // slides over it on scroll (CSS below), and nothing turns on a timer. Read here for focus order only:
  // the layout itself is CSS, so the first paint is already right.
  const phone = useMediaQuery("(max-width: 900px)");

  useEffect(() => {
    if (!added) return;
    const id = window.setTimeout(() => setAdded(null), 1400);
    return () => window.clearTimeout(id);
  }, [added]);

  const openOnHover = (i: number) => {
    if (window.matchMedia("(hover: hover)").matches) setOpen(i);
  };

  return (
    <section
      aria-label={t("home.heroGalleryLabel")}
      // clip, not hidden: a hidden overflow would stop the phone's rooms from sticking.
      className="bg-sapil-paper overflow-clip border-b border-sapil-line"
    >
      {/* The bottle's box leaves the same space (24px) under the room's title (28px padding, 21px line) and
          above its card (26px padding, 146px card), so the bottle sits evenly between them (owner 2026-12-30). */}
      <div className="[--bottle-top:73px] [--bottle-bottom:196px] grid grid-cols-[minmax(320px,31%)_minmax(0,1fr)] h-[var(--sapil-hero-h)] max-1100:grid-cols-[minmax(300px,36%)_minmax(0,1fr)] max-900:grid-cols-1 max-900:h-auto">
        <div
          data-hero-intro=""
          style={{ "--intro-ps": INTRO_START } as CSSProperties}
          className="flex flex-col justify-center py-[48px] short:py-[24px] pe-[clamp(28px,3.4vw,56px)] ps-[var(--intro-ps)] max-900:pt-[40px] max-900:pb-[34px] max-900:px-sapil-gut"
        >
          {/* Not a heading: the page's one H1 is the SEO title (see app/[site]/[locale]/(shop)/page.tsx). */}
          <p
            className={cx(
              "sapil-title font-sapil-serif [text-wrap:balance] text-[clamp(1.36rem,2.56vw,2.28rem)] !leading-[1.12] font-[400] !tracking-normal max-900:text-[clamp(1.24rem,5.6vw,1.68rem)] mb-[16px]",
              RISE,
            )}
            style={{ animationDelay: ".08s" }}
          >
            <ContentText><PartsText parts={hero.heading} /></ContentText>
          </p>
          {hero.lead ? (
            <p className={cx("text-[15px] text-sapil-ink-2 max-w-[380px]", RISE)} style={{ animationDelay:".16s" }}>
              <ContentText>{hero.lead}</ContentText>
            </p>
          ) : null}
          {hero.primary || hero.secondary ? (
            <div className={cx("flex gap-[10px] flex-wrap mt-[28px] short:mt-[20px] min-[901px]:[&_a]:!h-[44px] min-[901px]:[&_a]:!px-[18px]", RISE)} style={{ animationDelay:".24s" }}>
              {hero.primary ? (
                <Button href={hero.primary.href} LinkComponent={SapilLink}>
                  <ContentText>{hero.primary.label}</ContentText>
                </Button>
              ) : null}
              {hero.secondary ? (
                <Button href={hero.secondary.href} variant="line" LinkComponent={SapilLink}>
                  <ContentText>{hero.secondary.label}</ContentText>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        <div
          className="group/doors flex min-w-0 max-900:flex-col"
          aria-label={t("home.heroRoomsLabel")}
          role="group"
        >
          {hero.rooms.map((room, i) => {
            const on = i === open;
            // What a shopper can see and reach: the open room, or every room on a phone.
            const shown = on || phone;
            const bodyId = `${baseId}-door-${i}`;
            const p = room.piece.product;
            const roomHref = room.collection.slug ? `/collections/${room.collection.slug}` : "/collections";
            const productHref = `/products/${p.slug}`;
            return (
              <article
                key={room.id}
                // Brand colours only (guidelines 2026-12-30): the open room in beige, the doors white.
                style={{ "--wc": on ? "var(--sapil-beige)" : "var(--sapil-white)" } as CSSProperties}
                className={cx(
                  "relative min-w-0 overflow-hidden bg-[var(--wc)] [transition:background-color_.6s] border-s border-[rgba(30,27,24,.1)] [transition:flex-grow_.9s_var(--sapil-ease)] [flex:1_1_0]",
                  on && "!grow-[5.6]",
                  // Phones: a stack of open rooms, each sticking under the header as the next slides over it.
                  "max-900:!flex-none max-900:h-[clamp(470px,128vw,560px)] max-900:sticky max-900:top-[var(--sapil-sticky-h,64px)] max-900:border-s-0 max-900:rounded-t-[28px] max-900:shadow-[0_-12px_28px_-16px_rgba(30,27,24,.35)] max-900:![background-color:var(--sapil-stone-2)]",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "absolute left-1/2 top-[44%] w-[520px] h-[520px] [transform:translate(-50%,-50%)] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.6),rgba(255,255,255,0))] [transition:opacity_.9s]",
                    on ? "opacity-100" : "opacity-0",
                  )}
                />
                {p.imageUrl ? (
                  <span
                    aria-hidden="true"
                    className={cx(
                      "absolute left-1/2 top-[var(--bottle-top)] bottom-[var(--bottle-bottom)] [transition:transform_1s_var(--sapil-ease),opacity_.4s,width_.9s_var(--sapil-ease)] [filter:drop-shadow(0_26px_24px_rgba(30,27,24,.22))] max-900:w-[min(340px,86vw)] max-900:top-[15%] max-900:bottom-auto max-900:h-[52%] max-900:![transform:translateX(-50%)]",
                      // Open: as wide as the room allows (the pictures carry wide clear margins), so the bottle fills
                      // the space between title and card; closed doors keep the 420px crop.
                      on ? "w-[min(640px,calc(100%_-_48px))] [transform:translateX(-50%)]" : "w-[420px] [transform:translateX(-50%)_scale(1.06)]",
                    )}
                  >
                    <MediaImage
                      src={p.imageUrl}
                      alt={t("product.imageAlt", { name: p.title })}
                      fill
                      sizes="(max-width: 900px) 86vw, 640px"
                      preload={i === hero.initialRoom}
                      loading={i === hero.initialRoom ? "eager" : "lazy"}
                      className="!object-contain"
                    />
                  </span>
                ) : null}
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls={bodyId}
                  onClick={() => setOpen(i)}
                  onMouseOver={() => openOnHover(i)}
                  className={cx(
                    "absolute inset-0 z-[2] flex flex-col items-center justify-between py-[26px] text-center [transition:opacity_.4s] max-900:hidden",
                    on ? "opacity-0 pointer-events-none" : "hover:bg-[rgba(255,255,255,.25)]",
                  )}
                >
                  <span className="font-sapil-serif text-[18px] leading-[1] max-900:text-[16px] max-900:w-[28px]"><ContentText>{room.number}</ContentText></span>
                  <span className="[writing-mode:vertical-rl] [transform:rotate(180deg)] text-[11px] font-[500] tracking-[.2em] uppercase whitespace-nowrap bg-[var(--wc)] py-[14px] px-[4px] max-900:[writing-mode:horizontal-tb] max-900:[transform:none] max-900:p-0 max-900:bg-transparent">
                    {room.collection.name}
                  </span>
                </button>
                <SapilLink
                  href={productHref}
                  tabIndex={-1}
                  aria-label={t("home.viewProduct", { name: p.title })}
                  className={cx(
                    "absolute left-[18%] right-[18%] top-[var(--bottle-top)] bottom-[var(--bottle-bottom)] z-[2] max-900:top-[15%] max-900:bottom-auto max-900:h-[52%]",
                    !shown && "pointer-events-none",
                  )}
                />
                <div
                  id={bodyId}
                  className={cx(
                    "absolute inset-0 z-[3] flex flex-col justify-between pt-[28px] px-[clamp(22px,2.4vw,36px)] pb-[26px] pointer-events-none [&>*]:pointer-events-auto max-900:py-[22px] max-900:px-sapil-gut",
                    on
                      ? "opacity-100 visible [transition:opacity_.6s_.35s,visibility_0s]"
                      : "opacity-0 invisible [transition:opacity_.5s,visibility_0s_.5s] max-900:!opacity-100 max-900:!visible",
                  )}
                >
                  <div>
                    <p role="heading" aria-level={2} className="sapil-h text-[18px] leading-[1.15] font-[500] max-749:text-[16px] whitespace-nowrap max-900:whitespace-normal">
                      <ContentText><PartsText parts={room.title} /></ContentText>
                    </p>
                  </div>
                  <div className="bg-[rgba(255,253,250,.92)] rounded-sapil pt-[16px] pe-[16px] pb-[16px] ps-[18px] shadow-sapil">
                    <div className="flex items-center gap-[14px]">
                      <div className="min-w-0 me-auto">
                        {/* Owner 2026-12-30: no "Now showing" label and no "View piece" link (the bottle opens the
                            product too); the name is the product's link. */}
                        <SapilLink
                          href={productHref}
                          tabIndex={shown ? 0 : -1}
                          className="block font-sapil-serif font-[400] text-[16px] leading-[1.1] whitespace-nowrap overflow-hidden text-ellipsis hover:underline hover:underline-offset-[3px]"
                        >
                          {p.title}
                        </SapilLink>
                      </div>
                      {/* This shopper's price (the one rule, D56). */}
                      <SapilShopperPrice product={p} className="tabular-nums font-[500] text-[15px] whitespace-nowrap" />
                      {canBuyNow(p) ? (
                        <button
                          type="button"
                          tabIndex={shown ? 0 : -1}
                          aria-label={t("home.addToBag", { name: p.title })}
                          onClick={() => {
                            setAdded(room.id);
                            void addToCart({
                              sku: p.sku,
                              variantId: p.variantId,
                              slug: p.slug,
                              title: p.title,
                              imageUrl: p.imageUrl,
                              price: p.price,
                              currency: p.currency,
                            });
                          }}
                          className={cx(
                            "w-[48px] h-[48px] rounded-full grid place-items-center flex-none [transition:background_.2s,color_.2s] [&_svg]:w-[20px] [&_svg]:h-[20px]",
                            "bg-sapil-accent text-sapil-white border border-sapil-accent hover:bg-sapil-white hover:text-sapil-accent",
                          )}
                        >
                          {added === room.id ? <CheckIcon /> : <PlusIcon />}
                        </button>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between gap-[12px] mt-[14px] pt-[12px] border-t border-sapil-line">
                      <Button href={roomHref} LinkComponent={SapilLink} tabIndex={shown ? 0 : -1} className="!h-[40px] !px-[18px] !text-[14px]">
                        {room.ctaLabel ? <ContentText>{room.ctaLabel}</ContentText> : t("home.heroEnterRoom", { number: room.number })}
                      </Button>
                    </div>
                  </div>
                </div>
                <span aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[2px] z-[4] overflow-hidden max-900:hidden">
                  {on ? (
                    <b
                      key={open}
                      onAnimationEnd={() => {
                        if (!reduce && hero.autoAdvance) setOpen((k) => (k + 1) % hero.rooms.length);
                      }}
                      className={cx(
                        "block h-full bg-sapil-ink [transform:scaleX(0)] origin-left rtl:origin-right",
                        hero.autoAdvance && !reduce && "animate-sapil-dprog [@media(hover:hover)]:group-hover/doors:[animation-play-state:paused] group-focus-within/doors:[animation-play-state:paused]",
                      )}
                    />
                  ) : null}
                </span>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
