"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

const SHARE = [
  { label: "Facebook", href: "https://www.facebook.com/sharer/sharer.php" },
  { label: "Instagram", href: "https://www.instagram.com/swissarabian/" },
  { label: "WhatsApp", href: "https://wa.me/?text=" },
] as const;

/**
 * The article's share links: the only part of the article page that needs the browser (the full
 * address of the page as the shopper sees it). The article itself is a server component (UAE-G377).
 */
export function BlogShareLinks({
  sharePath,
  label,
}: {
  sharePath: string;
  label: string;
}) {
  // Full address in the browser; the path while rendering on the server (no mismatch).
  const shareUrl = useSyncExternalStore(
    noSubscribe,
    () => window.location.href,
    () => sharePath,
  );

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
      <span className="font-semibold text-sa-primary">{label}</span>
      {SHARE.map((item) => (
        <a
          key={item.label}
          href={
            item.label === "WhatsApp"
              ? `${item.href}${encodeURIComponent(shareUrl)}`
              : item.label === "Facebook"
                ? `${item.href}?u=${encodeURIComponent(shareUrl)}`
                : item.href
          }
          target="_blank"
          rel="noopener noreferrer"
          className="text-sa-muted transition-colors hover:text-terra"
        >
          {item.label}
        </a>
      ))}
    </div>
  );
}
