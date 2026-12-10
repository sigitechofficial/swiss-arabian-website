"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { cx } from "../../ui";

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

/** Space kept between the player and the buy box's Add to bag row. */
const BUY_ROW_GAP = 12;

/**
 * True while the small player would sit on the buy box's Add to bag row
 * (`data-sapil="buy-row"`). On a desktop the row is in the right-hand column,
 * the same corner as the player, so on common widths they overlapped. Measured
 * on scroll and resize, once per frame; any width where they don't meet keeps
 * the player.
 */
function useCoversBuyRow(frameRef: RefObject<HTMLDivElement | null>, active: boolean): boolean {
  const [covers, setCovers] = useState(false);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const player = frameRef.current?.getBoundingClientRect();
      const row = document.querySelector('[data-sapil="buy-row"]')?.getBoundingClientRect();
      setCovers(
        Boolean(
          player &&
            row &&
            row.width > 0 &&
            player.left < row.right + BUY_ROW_GAP &&
            player.right > row.left - BUY_ROW_GAP &&
            player.top < row.bottom + BUY_ROW_GAP &&
            player.bottom > row.top - BUY_ROW_GAP,
        ),
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [active, frameRef]);
  return active && covers;
}

/**
 * The product's PR video (admin product media), as on Swiss Arabian: a small
 * muted, looping player in the corner that can be enlarged or closed. Sits
 * above Sapil's sticky add-to-bag bar, and steps aside (fades out, out of the
 * tab order) while it would cover the buy box's Add to bag row. An enlarged
 * player stays: the shopper chose to watch it.
 */
export function PdpPrVideo({
  video,
  poster,
  title,
  resetKey,
  onError,
}: {
  video: { url: string; name: string | null };
  poster?: string;
  title: string;
  resetKey: string;
  onError: (url: string) => void;
}) {
  const t = useShopCopy();
  const [open, setOpen] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pip = usePictureInPicture(videoRef);
  const stepAside = useCoversBuyRow(frameRef, open && !expanded);

  useResetOnChange(resetKey, () => {
    setOpen(true);
    setExpanded(false);
  });

  if (!open) return null;

  return (
    <div
      ref={frameRef}
      data-sapil="pr-video"
      // Out of the way while it would cover Add to bag: invisible, not clickable, not focusable.
      inert={stepAside || undefined}
      aria-hidden={stepAside || undefined}
      className={cx(
        "fixed end-[20px] bottom-[96px] z-[50] aspect-[3/4.15] overflow-hidden rounded-[20px] bg-sapil-ink shadow-sapil-lg border-[3px] border-sapil-white [transition:width_.45s_var(--sapil-ease),opacity_.25s_ease,translate_.25s_ease] max-900:end-[12px] max-900:bottom-[calc(80px+env(safe-area-inset-bottom,0px))] max-900:rounded-[16px]",
        expanded ? "w-[min(320px,calc(100vw-32px))] max-900:w-[min(220px,calc(100vw-24px))]" : "w-[190px] max-900:w-[124px]",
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
      <button type="button" className={cx(BTN, "top-[6px] end-[6px]")} aria-label={t("pdpVideo.close")} onClick={() => setOpen(false)}>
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
