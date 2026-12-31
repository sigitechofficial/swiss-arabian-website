"use client";

import {
  m,
  useInView,
  useReducedMotion,
  type HTMLMotionProps,
  type TargetAndTransition,
  type UseInViewOptions,
} from "framer-motion";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useHydrated } from "@/hooks/useHydrated";
import { useMotionReady } from "@/lib/motion/motionReady";
import {
  fadeUpVariants,
  revealTransition,
  staggerContainerVariants,
  staggerItemVariants,
} from "@/lib/motion/variants";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Fade only — no vertical travel */
  fade?: boolean;
} & Omit<
  HTMLMotionProps<"div">,
  "children" | "initial" | "animate" | "variants"
>;

// Any part of it: a share could never be in view of a block many screens tall (a long order list).
const REVEAL_VIEW: UseInViewOptions = { once: true, amount: "some" };
const REVEAL_HIDDEN: TargetAndTransition = { opacity: 0, y: 22 };
const AT_ONCE = { duration: 0 };
const REVEAL_SHOWN: TargetAndTransition = { opacity: 1, y: 0 };
const REVEAL_FADE_HIDDEN: TargetAndTransition = { opacity: 0 };
const REVEAL_FADE_SHOWN: TargetAndTransition = { opacity: 1 };
const REVEAL_HIDDEN_AT_ONCE: TargetAndTransition = { ...REVEAL_HIDDEN, transition: AT_ONCE };
const REVEAL_FADE_HIDDEN_AT_ONCE: TargetAndTransition = { ...REVEAL_FADE_HIDDEN, transition: AT_ONCE };
const STAGGER_VIEW: UseInViewOptions = { once: true, amount: "some" };
const ITEM_VIEW: UseInViewOptions = { once: true, amount: 0.15, margin: "0px 0px -40px 0px" };
const ITEM_HIDDEN: TargetAndTransition = { opacity: 0, y: 20 };
const ITEM_HIDDEN_AT_ONCE: TargetAndTransition = { ...ITEM_HIDDEN, transition: AT_ONCE };
const ITEM_SHOWN: TargetAndTransition = { opacity: 1, y: 0 };

/**
 * Scroll reveal that never hides server-rendered content (UAE-G376) and never leaves content hidden
 * while the animation features are missing (798). Whether a block is shown is a value held here and
 * given to `animate`, not a command sent once: features that arrive late find it, and nothing is lost.
 *
 * - Part of the server HTML: starts visible (`initial: false`). Once the features are there, a block
 *   that is still below the fold is hidden, instantly and out of sight, and revealed when it scrolls in.
 * - Mounted after hydration (client navigation, async lists): animates in, but only when the features
 *   are already there. Without them it is drawn visible and stays so.
 */
function useScrollReveal(
  ref: RefObject<HTMLDivElement | null>,
  view: UseInViewOptions,
  hidden: TargetAndTransition | string,
  hiddenAtOnce: TargetAndTransition | string,
  shown: TargetAndTransition | string,
  /** False: show as soon as it mounts, wherever it is (`Stagger` mode `mount`). */
  waitForView = true,
) {
  const hydrated = useHydrated();
  const ready = useMotionReady();
  /** Drawn after hydration with the features there: the only blocks that start hidden. */
  const [startsHidden] = useState(hydrated && ready);
  /** Drawn after hydration without them: already on screen, never hidden again. */
  const [staysShown] = useState(hydrated && !ready);
  const [belowFold, setBelowFold] = useState(false);
  const isInView = useInView(ref, view);

  useEffect(() => {
    if (!ready || startsHidden || staysShown || !waitForView) return;
    const box = ref.current?.getBoundingClientRect();
    if (!box || box.top < window.innerHeight) return;
    // Measured once, when the features are there: later layout changes never hide content again.
    setBelowFold(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const show = isInView || !waitForView;
  if (startsHidden) return { initial: hidden, animate: show ? shown : hidden };
  return { initial: false as const, animate: belowFold && !show ? hiddenAtOnce : shown };
}

/** Scroll-triggered fade-up — use once per section block */
export function Reveal({
  children,
  className,
  delay = 0,
  fade = false,
  ...rest
}: RevealProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const reveal = useScrollReveal(
    ref,
    REVEAL_VIEW,
    fade ? REVEAL_FADE_HIDDEN : REVEAL_HIDDEN,
    fade ? REVEAL_FADE_HIDDEN_AT_ONCE : REVEAL_HIDDEN_AT_ONCE,
    fade ? REVEAL_FADE_SHOWN : REVEAL_SHOWN,
  );

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      ref={ref}
      className={className}
      initial={reveal.initial}
      animate={reveal.animate}
      transition={{ ...revealTransition, delay }}
      {...rest}
    >
      {children}
    </m.div>
  );
}

type StaggerProps = {
  children: ReactNode;
  className?: string;
  /**
   * `scroll` — play when in viewport (page sections).
   * `mount` — play as soon as the grid mounts (async lists).
   */
  mode?: "scroll" | "mount";
};

/**
 * Parent for staggered children — pair with StaggerItem.
 * `mount` mode avoids stuck opacity:0 when content appears after data fetch.
 */
export function Stagger({
  children,
  className,
  mode = "scroll",
}: StaggerProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const reveal = useScrollReveal(ref, STAGGER_VIEW, "hidden", "hiddenAtOnce", "show", mode === "scroll");

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      ref={ref}
      className={className}
      variants={staggerContainerVariants}
      initial={reveal.initial}
      animate={reveal.animate}
    >
      {children}
    </m.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div className={className} variants={staggerItemVariants}>
      {children}
    </m.div>
  );
}

/** Soft continuous float — decorative only, pauses with reduced motion */
export function SoftFloat({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      className={className}
      animate={{ y: [0, -6, 0] }}
      transition={{
        duration: 5.5,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      {children}
    </m.div>
  );
}

/** Single item that fades up when it enters the viewport (lazy grids). */
export function InViewItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const reveal = useScrollReveal(ref, ITEM_VIEW, ITEM_HIDDEN, ITEM_HIDDEN_AT_ONCE, ITEM_SHOWN);

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      ref={ref}
      className={className}
      initial={reveal.initial}
      animate={reveal.animate}
      transition={revealTransition}
    >
      {children}
    </m.div>
  );
}

export { fadeUpVariants };
