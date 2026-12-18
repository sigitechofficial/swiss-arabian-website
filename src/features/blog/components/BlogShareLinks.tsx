"use client";

import { useSyncExternalStore } from "react";
import { SHARE_NETWORKS } from "../utils/shareNetworks";

const noSubscribe = () => () => {};

/**
 * The article's share links: the only part of the article page that needs the browser (the full
 * address of the page as the shopper sees it). The article itself is a server component (UAE-G377).
 */
export function BlogShareLinks({
  sharePath,
  label,
  title,
  shareOn,
}: {
  sharePath: string;
  label: string;
  title: string;
  /** "Share on {network}" in the page's language for each network (the links' accessible names). */
  shareOn: Record<string, string>;
}) {
  // Full address in the browser; the path while rendering on the server (no mismatch).
  const shareUrl = useSyncExternalStore(noSubscribe, () => window.location.href.split("?")[0], () => sharePath);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-label">
      <span className="font-semibold text-sa-primary">{label}</span>
      {SHARE_NETWORKS.map((item) => (
        <a
          key={item.label}
          href={item.href(shareUrl, title)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={shareOn[item.label] ?? item.label}
          className="text-sa-muted transition-colors hover:text-terra"
        >
          {item.label}
        </a>
      ))}
    </div>
  );
}
