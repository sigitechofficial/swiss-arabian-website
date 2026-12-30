"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useMotionReady } from "@/lib/motion/motionReady";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";

/**
 * Sapil's sign-in photo panel, the same layout as Swiss Arabian's auth pages:
 * a slow, auto-rotating slideshow of Sapil lifestyle shots with crossfading
 * kicker / heading / body captions. Shots keep their right edge
 * (in every language), where the bottle name is printed. Desktop only; phones show just the form.
 */
const SLIDES = [
  {
    image: "https://cdn.shopify.com/s/files/1/0559/4228/3358/products/Sapil-Lifestyle-Solid-Blue-2.jpg",
    copy: "authSlide1",
  },
  {
    image: "https://cdn.shopify.com/s/files/1/0559/4228/3358/products/Sapil-Lifestyle-Intense-w.jpg",
    copy: "authSlide2",
  },
  {
    image: "https://sapil.com/cdn/shop/files/Sapil-Lifestyle-Chichi-1080x1080-1.jpg",
    copy: "authSlide3",
  },
] as const;

const BADGES = ["authBadgeGenuine", "authBadgeSecure", "authBadgeTrack"] as const;

const SLIDE_INTERVAL_MS = 6000;

export function SapilAuthSlides({ logoSrc, homeLabel }: { logoSrc: string; homeLabel: string }) {
  const t = useSapilCopy();
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => setIndex((current) => (current + 1) % SLIDES.length), SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [reduceMotion]);

  const slide = SLIDES[index];
  // Hidden first only when the animation features are there to show it (798).
  const motionReady = useMotionReady();
  const key = (part: "Kicker" | "Heading" | "Body") => `account.${slide.copy}${part}` as SapilCopyKey;

  return (
    <aside className="relative w-1/2 shrink-0 max-900:hidden">
      <div className="fixed inset-y-0 start-0 flex h-dvh w-1/2 flex-col justify-between overflow-hidden p-14 pb-20 max-1280:p-12 max-1280:pb-16">
        <div className="absolute inset-0 bg-sapil-ink" aria-hidden="true">
          <AnimatePresence>
            <m.img
              key={slide.image}
              src={slide.image}
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-right"
              initial={motionReady ? { opacity: 0, scale: 1.015 } : false}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2, ease: [0.22, 0.61, 0.36, 1] }}
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,.75),rgba(0,0,0,.2)_50%,rgba(0,0,0,.3))]" />
        </div>

        {/* Top left in every language: the bottle name is printed top right on the photos. */}
        <LocaleLink
          className="relative z-1 block h-16 w-52 self-start rtl:self-end max-1280:h-14 max-1280:w-44"
          aria-label={homeLabel}
          href="/"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- small brand logo from /public */}
          <img
            src={logoSrc}
            alt=""
            className="h-full w-full object-contain object-left [filter:brightness(0)_invert(0.93)_sepia(0.12)]"
          />
        </LocaleLink>

        <div className="relative z-1 min-h-[11.5rem]">
          <AnimatePresence mode="wait">
            <m.div
              key={slide.copy}
              className="flex max-w-[32rem] flex-col gap-3.5 text-sapil-white"
              initial={motionReady ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
            >
              {/* No kicker above the heading (owner 2026-12-30: no eyebrows anywhere). */}
              <h2 className="text-[clamp(1.5rem,2.08vw,1.8rem)] font-[500] leading-[1.07]">
                {t(key("Heading"))}
              </h2>
              <p className="text-[15px] leading-[1.625] text-[rgba(255,255,255,.88)] max-1280:text-[15px]">{t(key("Body"))}</p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {BADGES.map((badge) => (
                  <li key={badge} className="rounded-full border border-[rgba(255,255,255,.28)] bg-[rgba(255,255,255,.14)] px-3 py-2 text-[12px] text-sapil-white">
                    {t(`account.${badge}` as SapilCopyKey)}
                  </li>
                ))}
              </ul>
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </aside>
  );
}
