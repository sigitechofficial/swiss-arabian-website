"use client";

export function CaretIcon() {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      <path d="M2.5 4.5 6 8l3.5-3.5" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/** The account icon; filled once the shopper is signed in (UAE-G925: no signed-in cue). */
export function AccountIcon({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" data-signed-in={signedIn || undefined}>
      <circle cx="12" cy="8" r="3.5" fill={signedIn ? "currentColor" : "none"} />
      <path d="M5.5 19.2c.8-3 3.3-4.7 6.5-4.7s5.7 1.7 6.5 4.7" fill={signedIn ? "currentColor" : "none"} />
    </svg>
  );
}

export function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 8.5h11l-.85 11.2H7.35L6.5 8.5Z" />
      <path d="M9.2 8.5a2.8 2.8 0 0 1 5.6 0" />
    </svg>
  );
}

export function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 19.4s-6.4-3.9-8.5-7.4C2.2 9.6 3.4 6.8 6.3 6.8c1.6 0 2.8.9 3.5 2.1.7-1.2 1.9-2.1 3.5-2.1 2.9 0 4.1 2.8 2.8 5.2-2.1 3.5-8.1 7.4-8.1 7.4Z" />
    </svg>
  );
}
