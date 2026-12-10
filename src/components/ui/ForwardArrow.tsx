/**
 * "Go on" arrow for buttons and links inside the site (UAE-G929): it points forward in the reading
 * direction (left on Arabic pages). The outward ↗ is only for links that leave the site.
 */
export function ForwardArrow({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`inline-block size-[1em] shrink-0 rtl:-scale-x-100 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}
