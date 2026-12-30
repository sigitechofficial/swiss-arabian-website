# Sapil v2: shop pages (collections, all products, product, side cart, bag, checkout)

Owner (30 Dec 2026): build the v2 product page, collections page, all-products page, side cart, bag and checkout in
the v2 design's pattern (the landing page and The Scent Society). One commerce logic: every v2 page is a new view
over the shop's own hooks and data, never a second catalogue, bag or checkout.

## Switches (Website → Page designs, per market, Design 1 by default)

| Page key | Page | Design 2 |
|---|---|---|
| `collections` | `/collections` | `v2/shop/CollectionsV2Page.tsx` |
| `products` | `/products` (and `/products/p/N`) | `v2/shop/ProductsV2View.tsx` |
| `product` | `/products/[slug]` | `v2/shop/ProductV2Page.tsx` |
| `side-cart` | the bag panel on every page | `CartSideSheet` with `panelClassName` (`v2/shop/useV2SideCart.ts`) |
| `bag` | `/cart` | `v2/shop/BagCheckoutV2.tsx` (`BagV2Page`) |
| `checkout` | `/checkout` | `v2/shop/BagCheckoutV2.tsx` (`CheckoutV2Page`) |

The routes choose on the server (`pageDesign`, no request headers: the product and listing pages stay prerendered).
The side cart chooses in the browser from the market's page designs (`useSiteIntegrations().pageDesigns`).

Previews (local and dev only, never indexed): `/preview/design-2/collections`, `/preview/design-2/products`,
`/preview/design-2/products/<slug>`, `/preview/design-2/cart`, `/preview/design-2/checkout`. On every
`/preview/design-2/…` page the side cart is in the v2 look. The links are in both footers on local and dev.

## Same logic, new views

- **Product**: `useProductDetailPage`, `useProductPurchase` (quantity, stock and line limits, "bag full"), this
  shopper's price (`useProductDisplayPrice`, D56), instalments, offers, stock alert, wishlist, delivery promises and
  cut-off, notes, details fields, share, reviews, companions, related and recently viewed, PR video, sticky add bar.
  The route keeps metadata, Open Graph and JSON-LD.
- **All products**: `useSapilListing` (products, filters, sort, infinite pages, the address). A price edit
  (`?under=`) or an offer list (`?offer=`) keeps Design 1's views, which are built around them.
- **Collections**: `useCollectionsList` (the same list as Design 1, server-rendered first).
- **Bag, checkout, side cart**: the shop's own components (`SapilCartPage`, `SapilCheckoutPage`, `CartSideSheet`):
  address, delivery, payments (Tabby, Tamara, cards, cash), gift cards, store credit, points, questions, offers,
  gifts, errors. The v2 frame (header, footer) goes around them and the v2 look over them (`v2/shop/v2Skin.css`,
  scope `.sv2k`: square corners, thin lines, light uppercase headings, black tracked buttons). The skin's rules are
  `!important` in the base layer, so they win over the components' utilities without changing their classes.

## Navigation

- The v2 header (shop pages, landing, collection pages) has a **Collections** menu and **Shop all**. The menu is the
  market's header menu (Website → Navigation): the entry with the most collection links, in the admin's order
  (`v2/shop/useV2Collections.ts`), plus "All collections". Phones get the v2 menu (`V2PhoneMenu`), the landing too.
- The landing header keeps its section links after the menu; on screens under 1700px / 1500px the later section
  links step aside (every section stays one click away in the side dots).
- Every v2 collection page ends with the **previous and next collection** (`V2CollectionPager`): the header menu's
  order, or the market's collections list for a collection the menu does not list; it wraps around.

## Styles

`v2/shop/v2Shop.css` (header kept on screen, Collections menu, phone menu, page body `.sv2s`, tiles, listing bar,
product page, pager) and `v2/shop/v2Skin.css` (the v2 look over bag, checkout and side cart). Colours are the
`--sapil-v2-*` tokens; logical CSS only.

## Words

`src/brands/sapil/i18n/messages/<lang>/shopV2.json` (+ five preview link names in `shell.json`). Arabic and French
are on the pending list (`src/lib/i18n/translations-pending.json`), not machine-translated.

## Open

- Arabic and French wording; right-to-left check of the v2 pages.
- Admin names for the new page keys (the admin shows the keys).
- The collections list shows the collection's banner picture; a collection without one shows its name on mist.
