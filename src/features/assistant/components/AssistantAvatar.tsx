"use client";

import type { AccentClass } from "./accentClass";

/**
 * The assistant's mark: a small sparkle in the brand colour on a light disc with a fine ring, so it reads
 * as the house's concierge (never as a person, and not as a shopping-cart icon). `online` adds the status dot
 * used in the header.
 */
export function AssistantAvatar({
  size = 28,
  accent,
  online = false,
}: {
  size?: number;
  /** The brand colour class (bg-brand-accent): used as the sparkle's colour. */
  accent: AccentClass;
  online?: boolean;
  /** Kept for callers that still pass it. */
  ring?: boolean;
}) {
  const colour = accent.replace(/^bg-/, "text-");
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-black/10 ${colour}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
      data-assistant-avatar
    >
      <svg width={Math.round(size * 0.55)} height={Math.round(size * 0.55)} viewBox="0 0 24 24" fill="none">
        <path d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z" fill="currentColor" />
        <path d="M18.5 15c.2 1.8.9 2.5 2.7 2.7-1.8.2-2.5.9-2.7 2.7-.2-1.8-.9-2.5-2.7-2.7 1.8-.2 2.5-.9 2.7-2.7Z" fill="currentColor" opacity="0.6" />
      </svg>
      {online ? (
        <span className="absolute -bottom-0.5 -end-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-white" data-assistant-online />
      ) : null}
    </span>
  );
}

/** The small icon on a welcome suggestion: a sparkle, a star or a parcel, in the order they are offered. */
export function SuggestionIcon({ index }: { index: number }) {
  const common = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true } as const;
  if (index === 0) {
    return (
      <svg {...common}>
        <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg {...common}>
        <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.3-4.1 5.9-.9L12 3.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 3 4 7v10l8 4 8-4V7l-8-4ZM4 7l8 4m0 0 8-4m-8 4v10" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
