"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { ABOVE_BOTTOM_BAR } from "@/lib/layout/bottomBar";
import { cx } from "../../ui";
import { PlayIcon } from "../shared/icons";

const BTN =
  "absolute grid place-items-center w-[32px] h-[32px] rounded-full bg-[rgba(22,20,15,.45)] text-sapil-white [&_svg]:w-[16px] [&_svg]:h-[16px] hover:bg-[rgba(22,20,15,.7)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapil-white";

/** Safari's own picture-in-picture API (iPhone, iPad, older macOS Safari). */
type WebkitVideo = HTMLVideoElement & {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitPresentationMode?: string;
};

/** Whether this browser can pop the video out into a floating window. */
function canPictureInPicture(video: WebkitVideo): boolean {
  if (typeof document !== "undefined" && document.pictureInPictureEnabled && !video.disablePictureInPicture) return true;
  return Boolean(video.webkitSupportsPresentationMode?.("picture-in-picture"));
}

/**
 * Picture in picture for the player, on any screen where the browser offers it
 * (desktop browsers show their own button on hover; phones don't, so ours is shown).
 */
function usePictureInPicture(videoRef: RefObject<HTMLVideoElement | null>) {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const video = videoRef.current as WebkitVideo | null;
    if (!video) return;
    setSupported(canPictureInPicture(video));
    const on = () => setActive(true);
    const off = () => setActive(false);
    const webkit = () => setActive(video.webkitPresentationMode === "picture-in-picture");
    video.addEventListener("enterpictureinpicture", on);
    video.addEventListener("leavepictureinpicture", off);
    video.addEventListener("webkitpresentationmodechanged", webkit);
    return () => {
      video.removeEventListener("enterpictureinpicture", on);
      video.removeEventListener("leavepictureinpicture", off);
      video.removeEventListener("webkitpresentationmodechanged", webkit);
    };
  }, [videoRef]);
  const toggle = () => {
    const video = videoRef.current as WebkitVideo | null;
    if (!video) return;
    if (document.pictureInPictureEnabled && video.requestPictureInPicture) {
      const request =
        document.pictureInPictureElement === video ? document.exitPictureInPicture() : video.requestPictureInPicture();
      // Refused (e.g. not allowed right now): the small player simply stays.
      void Promise.resolve(request).catch(() => undefined);
      return;
    }
    video.webkitSetPresentationMode?.(video.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture");
  };
  return { supported, active, toggle };
}

/** The folded button's space from the buy box's Add to bag row. */
const BUY_ROW_GAP = 12;

/**
 * True while the folded button would sit on the buy box's Add to bag row
 * (`data-sapil="buy-row"`). On a desktop the row is in the end column, the
 * same corner as the button. Measured on scroll, resize and layout changes,
 * once per frame; any width where they don't meet keeps the button.
 */
function useCoversBuyRow(buttonRef: RefObject<HTMLElement | null>): boolean {
  const [covers, setCovers] = useState(false);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const button = buttonRef.current?.getBoundingClientRect();
      const row = document.querySelector('[data-sapil="buy-row"]')?.getBoundingClientRect();
      setCovers(
        Boolean(
          button &&
            row &&
            row.width > 0 &&
            button.left < row.right + BUY_ROW_GAP &&
            button.right > row.left - BUY_ROW_GAP &&
            button.top < row.bottom + BUY_ROW_GAP &&
            button.bottom > row.top - BUY_ROW_GAP,
        ),
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // The page's own layout changes too (the buy box arrives after the first paint).
    const layout = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    layout?.observe(document.body);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      layout?.disconnect();
    };
  }, [buttonRef]);
  return covers;
}

type Corner = "end" | "start" | "aside";

/**
 * Which bottom corner the open player takes: its own (end) corner, else the other bottom corner while the end one
 * would cover the Add to bag row (on wide screens the row can sit in the end column at the player's height), else
 * it steps aside. Both corners share the player's height, so only the sides are compared. Measured on scroll,
 * resize and layout changes, once per frame.
 */
function usePlayerCorner(boxRef: RefObject<HTMLElement | null>): Corner {
  const [corner, setCorner] = useState<Corner>("end");
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = boxRef.current?.getBoundingClientRect();
      const row = document.querySelector('[data-sapil="buy-row"]')?.getBoundingClientRect();
      if (!box || !row || row.width === 0 || box.top >= row.bottom + BUY_ROW_GAP || box.bottom <= row.top - BUY_ROW_GAP) {
        setCorner("end");
        return;
      }
      const rtl = getComputedStyle(document.documentElement).direction === "rtl";
      const span = box.width + 2 * BUY_ROW_GAP + 20;
      const right: [number, number] = [window.innerWidth - span, window.innerWidth];
      const left: [number, number] = [0, span];
      const meets = ([from, to]: [number, number]) => row.left < to && row.right > from;
      const [end, start] = rtl ? [left, right] : [right, left];
      setCorner(!meets(end) ? "end" : !meets(start) ? "start" : "aside");
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // The page's own layout changes too (the buy box arrives after the first paint).
    const layout = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    layout?.observe(document.body);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      layout?.disconnect();
    };
  }, [boxRef]);
  return corner;
}

type PdpPrVideoProps = {
  video: { url: string; name: string | null };
  poster?: string;
  title: string;
  resetKey: string;
  onError: (url: string) => void;
};

/**
 * The product's PR video (admin product media): open and playing in the corner when the page opens
 * (owner 2026-12-31). Closing folds it into a small round button that opens it again; a shopper who
 * closed it keeps it folded on the next products of the visit.
 */
export function PdpPrVideo({ resetKey, ...player }: PdpPrVideoProps) {
  const [watching, setWatching] = useState(() => !closedThisVisit());
  useResetOnChange(resetKey, () => setWatching(!closedThisVisit()));
  const close = () => {
    rememberClosed(true);
    setWatching(false);
  };
  const open = () => {
    rememberClosed(false);
    setWatching(true);
  };

  return watching ? (
    <Player {...player} onClose={close} />
  ) : (
    <FoldedButton poster={player.poster} title={player.title} onOpen={open} />
  );
}

const CLOSED_KEY = "sapil-pr-video-closed";
/** Whether the shopper closed the video earlier in this visit (the tab's session). */
function closedThisVisit(): boolean {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(CLOSED_KEY) === "1";
  } catch {
    return false;
  }
}
function rememberClosed(closed: boolean) {
  try {
    if (closed) window.sessionStorage.setItem(CLOSED_KEY, "1");
    else window.sessionStorage.removeItem(CLOSED_KEY);
  } catch {
    // Storage blocked: the choice lasts for this page only.
  }
}

const SLOT =
  "fixed end-[20px] z-[50] overflow-hidden border-[3px] border-sapil-white bg-sapil-ink shadow-sapil-lg [transition:opacity_.25s_ease,translate_.25s_ease] max-900:end-[12px]";
/** Above the chat button (the room it reports, 12px gap included) and any bar pinned to the bottom (Add to bag). */
const SLOT_STYLE = { bottom: ABOVE_BOTTOM_BAR("max(20px, var(--sa-floating-space, 0px))") };

/**
 * The folded video: a 56px button with the product's photo. It steps aside
 * (fades out, out of the tab order) while it would cover the Add to bag row.
 */
function FoldedButton({ poster, title, onOpen }: { poster?: string; title: string; onOpen: () => void }) {
  const t = useShopCopy();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const stepAside = useCoversBuyRow(buttonRef);
  return (
    <button
      ref={buttonRef}
      type="button"
      data-sapil="pr-video"
      // Out of the way while it would cover Add to bag: invisible, not clickable, not focusable.
      inert={stepAside || undefined}
      aria-hidden={stepAside || undefined}
      aria-label={t("pdpVideo.open", { title })}
      onClick={onOpen}
      style={SLOT_STYLE}
      className={cx(
        SLOT,
        "grid size-[56px] cursor-pointer place-items-center rounded-full p-0 text-sapil-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapil-ink",
        stepAside && "opacity-0 translate-y-[12px] pointer-events-none",
      )}
    >
      {poster ? <MediaImage src={poster} alt="" fill sizes="56px" className="object-cover" /> : null}
      <span className="relative grid size-[28px] place-items-center rounded-full bg-[rgba(22,20,15,.55)] [&_svg]:size-[18px]">
        <PlayIcon />
      </span>
    </button>
  );
}

/**
 * The open player: muted, looping, can be enlarged, popped out or closed. It never covers the Add to bag row: it
 * takes the other bottom corner, or steps aside when both would (usePlayerCorner).
 */
function Player({ video, poster, title, onError, onClose }: Omit<PdpPrVideoProps, "resetKey"> & { onClose: () => void }) {
  const t = useShopCopy();
  const [expanded, setExpanded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pip = usePictureInPicture(videoRef);
  const boxRef = useRef<HTMLDivElement>(null);
  const corner = usePlayerCorner(boxRef);
  const stepAside = corner === "aside" && !expanded;

  return (
    <div
      ref={boxRef}
      data-sapil="pr-video"
      style={SLOT_STYLE}
      inert={stepAside || undefined}
      className={cx(
        SLOT,
        corner === "start" && "end-auto start-[20px] max-900:end-auto max-900:start-[12px]",
        "aspect-[3/4.15] rounded-[18px] [transition:width_.45s_var(--sapil-ease),opacity_.25s_ease,translate_.25s_ease] max-900:rounded-[14px]",
        // A little smaller than before (owner 2026-12-31).
        expanded ? "w-[min(280px,calc(100vw-32px))] max-900:w-[min(200px,calc(100vw-24px))]" : "w-[150px] max-900:w-[108px]",
        stepAside && "opacity-0 translate-y-[12px] pointer-events-none",
      )}
    >
      <video
        ref={videoRef}
        className="block w-full h-full object-cover"
        src={video.url}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        // The stored name is the file name ("flower.mp4"): shoppers hear the product instead.
        aria-label={t("pdpVideo.label", { title })}
        onError={() => onError(video.url)}
      />
      <button type="button" className={cx(BTN, "top-[6px] end-[6px]")} aria-label={t("pdpVideo.close")} onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
      <button
        type="button"
        className={cx(BTN, "bottom-[6px] start-[6px]")}
        aria-label={expanded ? t("pdpVideo.shrink") : t("pdpVideo.expand")}
        aria-pressed={expanded}
        onClick={() => setExpanded((current) => !current)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {pip.supported ? (
        <button
          type="button"
          className={cx(BTN, "bottom-[6px] end-[6px]")}
          aria-label={t("pdpVideo.pictureInPicture")}
          aria-pressed={pip.active}
          onClick={pip.toggle}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
            <rect x="12" y="12" width="7" height="5" rx="1" fill="currentColor" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
