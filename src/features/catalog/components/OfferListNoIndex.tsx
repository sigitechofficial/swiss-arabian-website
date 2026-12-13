/**
 * O5: an offer's product list is a filter of the shop, not a page of its own: search engines are
 * asked not to index it (its canonical is /products). Rendered by every brand's listing.
 */
export function OfferListNoIndex() {
  return <meta name="robots" content="noindex, follow" />;
}
