# Sapil v2: collection pages

Owner decisions (30 Dec 2026): every collection page uses the **"The Scent Society — Sapil"** design
(claude.ai artifact `XvKz16RqwhG6Vc8BwUP8xn`). **The Scent Society is drawn exactly** (its 3D scene);
**every other collection is adapted**: the same dark room, colour per bottle and scroll story, drawn flat with each
product's own bottle photo and our catalogue's words. Parts the catalogue has no content for are left out.

Switch: Website → Page designs → **Collection → Design 2** (page key `collection`), per market, off by default.
Only the first page of a collection changes; `/collections/<slug>?page=2…` keeps Design 1.

## Nothing Design 1 shows is lost

The v2 views plug into the shared collection route (`CollectionListing`), so the route still does its data loading,
redirects, 404, structured data (ItemList, breadcrumbs, FAQPage), the collection's questions and its SEO text.
Under the v2 story the page shows the collection's full listing **without the Design 1 hero and breadcrumbs**
(their name, words and count are in the v2 intro): filters, sort, every product with add-to-bag, signature notes,
more details, other collections (`SapilCollectionView` with `bare`).

## Files

| Part | File |
|---|---|
| Route: Design 1 or 2, Scent Society or adapted | `src/brands/sapil/pages/catalog/SapilListings.tsx` (`collectionView`) |
| v2 views for the route | `src/brands/sapil/v2/collection/CollectionV2Views.tsx` |
| The Scent Society page (markup) | `src/brands/sapil/v2/collection/SocietyV2Client.tsx` |
| The design's 3D script (three r160), started and stopped by the page | `src/brands/sapil/v2/collection/societyScene.js` |
| The design's own depth-of-field shader (sharp front bottle, transparent canvas) | `src/brands/sapil/v2/collection/three/` |
| The design's colours and our slugs for the eight | `src/brands/sapil/v2/collection/societyData.ts` |
| Adapted page for every other collection | `src/brands/sapil/v2/collection/CollectionV2Client.tsx` |
| Shared v2 header (design header + search, account, bag) | `src/brands/sapil/v2/collection/SocietyHeader.tsx` |
| Styles (design CSS scoped to `.ssoc`; adapted page) | `societyV2.css`, `collectionV2.css` |
| Words | `src/brands/sapil/i18n/messages/<lang>/collectionV2.json` (`soc_<key>_*`: the design's product texts) |
| Pictures | `public/assets/sapil-v2/society/` (WebP; `i-*-m.webp` = phone size) |
| Bottle colour on listing cards | `ProductSummary.bottleColor` (from the API's `bottleColor`) |

## Speed

- three.js and the 3D script load only on The Scent Society page, after it has painted (dynamic import).
- The design waited for all 40 pictures (4.3 MB, one after another) before opening. Now all are requested at once,
  the page opens when the eight bottles are in (about 0.5 MB), and the ingredient photos follow in chapter order
  while the intro plays; a chapter whose photo is not in yet keeps its bottle. Phones get half-width photos.
- Pictures are WebP (society 11.8 → 5.3 MB on disk including phone copies; landing 3.4 MB).
- Adapted pages: the intro rises in with CSS from the first paint, bottle photos are sized by `next/image`.
- Landing: pictures below the first screen load lazily; the hero bottles are fetched first.

## Differences from the design / open

- The Scent Society keeps the design's eight-fragrance series even though the catalogue collection holds four and the set;
  every one of them links to its product page with the live price.
- The site's cookie notice and chat button sit over the page (the design has neither).
- Our catalogue has no top/heart/base notes per product: the adapted pages show family, concentration and size instead.
- Arabic text and right-to-left mirroring are still to do (English shows until then).
