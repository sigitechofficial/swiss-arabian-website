"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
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
 * (`data-sapil="buy-row"`). On a desktop the row is in the right-hand column,
 * the same corner as the button. Measured on scroll and resize, once per
 * frame; any width where they don't meet keeps the button.
 */
function useCoversBuyRow(buttonRef: RefObject<HTMLButtonElement | null>): boolean {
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
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [buttonRef]);
  return covers;
}

type PdpPrVideoProps = {
  video: { url: string; name: string | null };
  poster?: string;
  title: string;
  resetKey: string;
  onError: (url: string) => void;
};

/**
 * The product's PR video (admin product media), as on Swiss Arabian: a small
 * round button in the corner that opens the player on a tap. The film is only
 * downloaded once the shopper asks for it. Closing folds it back into the button.
 */
export function PdpPrVideo({ resetKey, ...player }: PdpPrVideoProps) {
  const [watching, setWatching] = useState(false);
  useResetOnChange(resetKey, () => setWatching(false));

  return watching ? (
    <Player {...player} onClose={() => setWatching(false)} />
  ) : (
    <FoldedButton poster={player.poster} title={player.title} onOpen={() => setWatching(true)} />
  );
}

/** Above Sapil's sticky add-to-bag bar. */
const SLOT =
  "fixed end-[20px] bottom-[96px] z-[50] overflow-hidden border-[3px] border-sapil-white bg-sapil-ink shadow-sapil-lg max-900:end-[12px] max-900:bottom-[calc(80px+env(safe-area-inset-bottom,0px))]";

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
      className={cx(
        SLOT,
        "grid size-[56px] cursor-pointer place-items-center rounded-full p-0 text-sapil-white [transition:opacity_.25s_ease,translate_.25s_ease] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapil-ink",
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

/** The open player: muted, looping, can be enlarged, popped out or closed. The shopper chose to watch it, so it stays. */
function Player({ video, poster, title, onError, onClose }: Omit<PdpPrVideoProps, "resetKey"> & { onClose: () => void }) {
  const t = useShopCopy();
  const [expanded, setExpanded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pip = usePictureInPicture(videoRef);

  return (
    <div
      data-sapil="pr-video"
      className={cx(
        SLOT,
        "aspect-[3/4.15] rounded-[20px] [transition:width_.45s_var(--sapil-ease)] max-900:rounded-[16px]",
        expanded ? "w-[min(320px,calc(100vw-32px))] max-900:w-[min(220px,calc(100vw-24px))]" : "w-[190px] max-900:w-[124px]",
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
