"use client";

import {
  motion,
  useAnimationControls,
  useInView,
  useReducedMotion,
  type HTMLMotionProps,
  type TargetAndTransition,
  type UseInViewOptions,
} from "framer-motion";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useHydrated } from "@/hooks/useHydrated";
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

const REVEAL_VIEW: UseInViewOptions = { once: true, amount: 0.12 };
const REVEAL_HIDDEN: TargetAndTransition = { opacity: 0, y: 22 };
const REVEAL_SHOWN: TargetAndTransition = { opacity: 1, y: 0 };
const REVEAL_FADE_HIDDEN: TargetAndTransition = { opacity: 0 };
const REVEAL_FADE_SHOWN: TargetAndTransition = { opacity: 1 };
const STAGGER_VIEW: UseInViewOptions = { once: true, amount: 0.05 };
const ITEM_VIEW: UseInViewOptions = { once: true, amount: 0.15, margin: "0px 0px -40px 0px" };
const ITEM_HIDDEN: TargetAndTransition = { opacity: 0, y: 20 };
const ITEM_SHOWN: TargetAndTransition = { opacity: 1, y: 0 };

/**
 * Scroll reveal that never hides server-rendered content (UAE-G376). Content that is part of the
 * server HTML starts visible (`initial: false`), so the store-locator heading, blog hero and account
 * content are readable before (and without) JavaScript. After hydration, only content that is still
 * below the fold is hidden, instantly and out of sight, and revealed when it scrolls in. Content
 * that mounts after hydration (client navigation, async lists) animates in as before.
 */
function useScrollReveal(
  ref: RefObject<HTMLDivElement | null>,
  view: UseInViewOptions,
  hidden: TargetAndTransition | string,
  shown: TargetAndTransition | string,
  /** False: show as soon as it mounts, wherever it is (`Stagger` mode `mount`). */
  waitForView = true,
) {
  const controls = useAnimationControls();
  const hydrated = useHydrated();
  // Whether this block was first drawn after hydration (not part of the server HTML).
  const [mountedOnClient] = useState(hydrated);
  const isInView = useInView(ref, view);

  useEffect(() => {
    if (mountedOnClient) return;
    const box = ref.current?.getBoundingClientRect();
    if (box && box.top >= window.innerHeight) controls.set(hidden);
    // Only once, on mount: later layout changes never hide content again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isInView || !waitForView) void controls.start(shown);
  }, [controls, isInView, waitForView, shown]);

  return { controls, initial: mountedOnClient ? hidden : (false as const) };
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
    fade ? REVEAL_FADE_SHOWN : REVEAL_SHOWN,
  );

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={reveal.initial}
      animate={reveal.controls}
      transition={{ ...revealTransition, delay }}
      {...rest}
    >
      {children}
    </motion.div>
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
  const reveal = useScrollReveal(ref, STAGGER_VIEW, "hidden", "show", mode === "scroll");

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      variants={staggerContainerVariants}
      initial={reveal.initial}
      animate={reveal.controls}
    >
      {children}
    </motion.div>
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
    <motion.div className={className} variants={staggerItemVariants}>
      {children}
    </motion.div>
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
    <motion.div
      className={className}
      animate={{ y: [0, -6, 0] }}
      transition={{
        duration: 5.5,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      {children}
    </motion.div>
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
  const reveal = useScrollReveal(ref, ITEM_VIEW, ITEM_HIDDEN, ITEM_SHOWN);

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={reveal.initial}
      animate={reveal.controls}
      transition={revealTransition}
    >
      {children}
    </motion.div>
  );
}

export { fadeUpVariants };
