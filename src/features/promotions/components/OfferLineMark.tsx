/**
 * The small tag mark before an offer line on product cards (shop grid and shopping assistant), so
 * the line reads as an offer and never as a price or a price badge. Decorative.
 */
export function OfferLineMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" focusable="false">
      <path d="M8.6 1.75H13.5a.75.75 0 0 1 .75.75v4.9a.75.75 0 0 1-.22.53l-6.1 6.1a.75.75 0 0 1-1.06 0L1.97 9.13a.75.75 0 0 1 0-1.06l6.1-6.1a.75.75 0 0 1 .53-.22Z" />
      <circle cx="11" cy="5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
