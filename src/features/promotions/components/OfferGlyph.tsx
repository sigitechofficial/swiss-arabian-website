import type { OfferIcon } from "../types/offerVoucher";

/**
 * The icon for an offer's kind (gift, bundle, delivery, card, bank, clock, star, tag), drawn in
 * currentColor so each brand colours it: Swiss Arabian's offers for you and Sapil's "Ways to save"
 * share one icon set (owner 2026-12-13).
 */
export function OfferGlyph({ icon }: { icon: OfferIcon }) {
  const common = {
    viewBox: "0 0 20 20",
    fill: "none",
    "aria-hidden": true as const,
    className: "size-5",
  };
  if (icon === "bundle") {
    return (
      <svg {...common}>
        <rect
          x="3"
          y="8"
          width="9"
          height="9"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <rect
          x="8"
          y="3"
          width="9"
          height="9"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    );
  }
  if (icon === "delivery") {
    return (
      <svg {...common}>
        <path d="M2.5 13.2V6.2h8.2v7" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M10.7 8.2h3.1l2.7 2.6v2.4h-1.6"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle
          cx="6"
          cy="14.2"
          r="1.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle
          cx="13.4"
          cy="14.2"
          r="1.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    );
  }
  if (icon === "card") {
    return (
      <svg {...common}>
        <rect
          x="2.5"
          y="4.5"
          width="15"
          height="11"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path d="M2.5 8.2h15" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  if (icon === "star") {
    return (
      <svg {...common}>
        <path
          d="m10 3 1.8 3.7 4.1.6-3 2.9.7 4.1L10 12.4 6.4 14.3l.7-4.1-3-2.9 4.1-.6z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (icon === "gift") {
    return (
      <svg {...common}>
        <rect
          x="3.5"
          y="8"
          width="13"
          height="8.5"
          rx="1.2"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M3.5 11.2h13M10 8v8.5M10 8c0-2.2-1.4-3.5-2.8-3.5S5.2 6 6.6 7.4C7.6 8.4 10 8 10 8Zm0 0c0-2.2 1.4-3.5 2.8-3.5S14.8 6 13.4 7.4C12.4 8.4 10 8 10 8Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (icon === "bank") {
    return (
      <svg {...common}>
        <path
          d="M3 8.5 10 4l7 4.5M4.5 9v5.5M8 9v5.5M12 9v5.5M15.5 9v5.5M3.5 15.5h13"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (icon === "clock") {
    return (
      <svg {...common}>
        <circle
          cx="10"
          cy="10"
          r="6.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M10 6.5V10l2.4 1.6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path
        d="M4 10.2 10 4.5l6 5.7v5.3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="1.2" fill="currentColor" />
    </svg>
  );
}
