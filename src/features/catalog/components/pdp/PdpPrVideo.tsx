"use client";

import { useState } from "react";
import { videoClose, videoEl, videoExpand, videoExpanded, videoFrame, videoPill } from "@/styles/pdpChrome";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { ABOVE_BOTTOM_BAR } from "@/lib/layout/bottomBar";

type PdpPrVideoProps = {
  video: { url: string; name: string | null };
  poster?: string;
  title: string;
  resetKey: string;
  onError: (url: string) => void;
};

/**
 * The floating product video (UAE-G839). It sits at the reading end (the left in Arabic), in the
 * floating slot above the shopping assistant's button and above any bar pinned to the bottom, so
 * the two never stack on each other. On phones it starts as a small round button and opens on a
 * tap: at load it never covers the product's name or price.
 */
export function PdpPrVideo({ video, poster, title, resetKey, onError }: PdpPrVideoProps) {
  const t = useShopCopy();
  const phone = useMediaQuery("(max-width: 767px)");
  const [open, setOpen] = useState(true);
  const [expanded, setExpanded] = useState(false);
  // Phones: folded into the round button until the shopper asks for the video.
  const [watching, setWatching] = useState(false);

  useResetOnChange(resetKey, () => {
    setOpen(true);
    setExpanded(false);
    setWatching(false);
  });

  if (!open) return null;
  // Above the assistant's 56px button (bottom 0.75rem) with a 12px gap, and above a pinned bar.
  const slot = { bottom: ABOVE_BOTTOM_BAR("calc(0.75rem + 56px + 12px)") };

  if (phone && !watching) {
    return (
      <button
        type="button"
        className={videoPill}
        style={{ ...slot, backgroundImage: poster ? `url(${JSON.stringify(poster).slice(1, -1)})` : undefined }}
        aria-label={t("pdpVideo.open", { title })}
        onClick={() => setWatching(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 7.5v9l7.5-4.5L9 7.5Z" fill="currentColor" />
        </svg>
      </button>
    );
  }

  return (
    <div className={`${videoFrame}${expanded ? ` ${videoExpanded}` : ""}`} style={slot}>
      <video
        className={videoEl}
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
      <button
        type="button"
        className={videoClose}
        aria-label={t("pdpVideo.close")}
        // On a phone, closing folds it back into the round button; elsewhere it goes away.
        onClick={() => (phone ? setWatching(false) : setOpen(false))}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
      <button
        type="button"
        className={videoExpand}
        aria-label={expanded ? t("pdpVideo.shrink") : t("pdpVideo.expand")}
        onClick={() => setExpanded((current) => !current)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4"
            fill="none"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
