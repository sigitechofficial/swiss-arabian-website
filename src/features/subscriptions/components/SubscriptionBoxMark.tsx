/**
 * A subscription's picture when its plan has none (owner 2026-12-22: "an icon that can work for all
 * types of subscriptions instead of an empty product card"): a gift box inside a circular "every
 * month" arrow, in the brand's copper and gold tokens, drawn on the tile's own product ground.
 */
export function SubscriptionBoxMark({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {/* The repeat: two arcs chasing each other round the box. */}
      <g className="stroke-[var(--sa-text-gold)]" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M41.5 21A18 18 0 0 0 10.5 11.5" />
        <path d="M10 7.5v4.5h4.5" />
        <path d="M6.5 27a18 18 0 0 0 31 9.5" />
        <path d="M38 40.5V36h-4.5" />
      </g>
      {/* The box: lid, body and ribbon. */}
      <rect x="15" y="22" width="18" height="12" rx="1.5" className="fill-[var(--copper)]" />
      <rect x="13.5" y="18" width="21" height="5" rx="1.5" className="fill-[var(--copper-soft)]" />
      <rect x="22.5" y="18" width="3" height="16" className="fill-[color-mix(in_srgb,var(--sa-text-gold)_45%,white)]" />
      <path
        d="M24 18c-1.6-3-5.4-3.6-5.6-1.4-.2 1.9 3 1.9 5.6 1.4zM24 18c1.6-3 5.4-3.6 5.6-1.4.2 1.9-3 1.9-5.6 1.4z"
        className="fill-[color-mix(in_srgb,var(--sa-text-gold)_45%,white)]"
      />
    </svg>
  );
}
