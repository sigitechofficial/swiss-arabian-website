# Sapil v2: landing page design review

Design: "Sapil UAE | Fragrances for every mood, every moment" (claude.ai artifact P7yCThBYgw5ef2YY1XCiio), reviewed 30 Dec 2026.
The design is one long single page (about 42,500 px tall at 1440 wide, 28,000 px on a phone) driven by scroll.
It is built with GSAP 3.12.5 + ScrollTrigger (pinned, scrubbed scenes) and Lenis (smooth scrolling). 101 images (7.2 MB).

The current Sapil website stays exactly as it is. v2 is built beside it.

---

## 1. Page structure, top to bottom

| # | Section | What it does | Pinned scroll length (1440 wide) |
|---|---|---|---|
| 0 | Loader | White screen, black logo, a thin progress bar filled by the hero images loading, then slides up | none |
| 1 | Announcement bar | "Free shipping on orders above AED 100 · Easy 7-day return policy", 11px uppercase, tracked | none |
| 2 | Header | Fixed, frosted white (88% white, 12px blur). Left: 6 section links (anchor jumps). Centre: black logo. Right: "UAE · AED" pill and a black "Shop now" pill. Hides on scroll down, shows on scroll up, sticks to top with a line after 30px | none |
| 3 | Hero "Welcome" | Grey gradient wall, faint big Sapil logo (5% opacity). Two shelves (planks) with 4 bottles each, which follow the mouse (parallax) and tilt the whole unit in 3D. Side texts: "The Scent Society" (left) and "Every collection" (right). On scroll: shelves fly apart, the logo zooms away, and the title "Fragrances for every mood, every moment" rises line by line, with "Sapil · since 1997" | 160% of the screen |
| 4 | Our story | Big 26–56px paragraph whose words light up one by one as you scroll; three small pill "chips" with bottle pictures sit inside the sentence | 45% |
| 5 | New faces | "Every version of you" / "The new launch campaign": 5 campaign photos (Luminous, Magnetic, Bold, Vibrant, Flirty) in a staggered row with parallax and zoom-out, name + price under each | 55% |
| 6 | New launches | Full-screen colour scene per bottle. 6 launches (Musk to Dawn, The Amber Effect, Bleu Vetiver, Very Vanilla, Solid Legacy, Chichi Fantasy). Huge white word behind the bottle (DAWN, AMBER, VETIVER…), bottle flies in/out, background colour changes. Bottom band: family, name, tagline, top/heart/base notes, price, "See the box" (3D flip to the box picture) and "Shop". Thumbnails at the bottom jump to each | 450% |
| 7 | The Scent Society | 4 bottles × 3 note stages = 12 steps. A tall pill "window" shows an ingredient photo (top, heart, base), the bottle stands in front, leader lines point to the notes. Ends on an "all eight bottles" screen: they drop in with a bounce, the set price "AED 301 / AED 396 · Save 24%", buttons "Enter The Scent Society" and "Shop the set" | 760% |
| 8 | Collections | Horizontal scroll through 10 collections (Zeyn, Alchemy, Sarab, Royale, Ombre, Elixir, Oudelicious, Intense, Solid, Rave & Bound). Each panel has its own colour, a lifestyle photo, a big name, "3 fragrances · from AED 105" and 3–4 bottles with prices that swing in with a 3D turn | about 1,660% |
| 9 | Shop by notes | 8 round note tabs with ingredient pictures (Floral, Fruity, Gourmand, Woody, Oriental, Spicy, Fresh / Citrus, Aromatic). The background tint changes per note, bottles drop in with a bounce into a sideways shelf, "19 floral fragrances · see all", arrows | 60% |
| 10 | Shop by mood | 6 people cut-outs in a row (Confident, Playful, Romantic, Bold, Fresh, Calm). The active one grows and turns colour, the others go grey. Right side: big mood name, line, 5 bottles, "Shop playful →" | 380% |
| 11 | Best sellers | "What the UAE is wearing": two rows of 9 lifestyle photos each, scrolling sideways forever in opposite directions, speeding up and skewing with the scroll speed, slowing on hover | 45% |
| 12 | Promises | 4 icons: Free delivery (over AED 100), Complimentary samples, Secure payments (Visa, Mastercard, Amex), Customer service (WhatsApp) | none |
| 13 | Newsletter | "Be the first to know", underlined email field, "Subscribe" | none |
| 14 | Footer | Black. Sapil UAE + WhatsApp number + market pills (UAE, KSA, Qatar, Oman, Global), Shop, Customer care, Policies columns, a full-width white Sapil logo that rises in, copyright line | none |
| – | Always on screen | 2px black progress bar at the very top; dot navigation on the right (labels on hover); a "Top" button; a dark hint bubble per section ("Move over the shelf, then scroll slowly"…) that shows for 3.4s | – |

## 2. Look

- **Type:** Poppins only (weights 200, 300, 400, 500, 600). Body 300 16px/1.6. Titles are thin (200–300) and **uppercase with wide tracking** (0.12–0.2em): section titles 24–38px, sub-labels 11.5px, nav 10.5px, buttons 11.5px. Story text 26–56px, not uppercase.
- **Colour:** white paper, mist #f3f3f1, ink #111, ink-2 #2b2b2b, muted #707070, lines 12% ink. Black buttons with 2px corners, outlined buttons. Each bottle, collection, note and mood has its own soft background tint (for example Musk #f6dcdc, Amber #f1c49b, Bleu #c9d6ee, Vanilla #f2dcc0).
- **Logo:** black (brightness 0) in the header and loader, white in the footer. This matches our 29 Dec black logo.
- **Images:** bottle cut-outs (46), boxes (6), campaign/lifestyle photos (29), ingredient photos for top/heart/base (13), mood people (6).

## 3. What works well

1. One strong idea per scene: each launch gets the whole screen, colour and a huge word.
2. The Scent Society story (notes opening up per bottle) explains a product better than a grid.
3. Real products, real prices, notes per launch, set price with saving.
4. Phone layout is planned (sides and leader lines hidden, notes become one line, tabs scroll sideways, moods stack).

## 4. Problems found in the design (must fix while building, without changing the look)

### Broken or wrong
1. **"Enter The Scent Society" links to another claude.ai design**, not to our shop. Must go to our Scent Society collection page.
2. **Every product link goes to uae.sapil.com** (the old Shopify shop) and opens a new tab. Must go to our own product pages, same tab.
3. **The "Shop now" pill and the footer "Shop" links go to uae.sapil.com**. The footer "Customer care" and "Policies" entries are plain text, not links.
4. **Return promise conflict:** the bar says "Easy 7-day return policy"; our site's real return window is set per market in the admin (the product page says 14 days in the UAE). It must read the real window.
5. **Reduced motion is switched off by force** (`RM=false`): people who ask their phone for less motion still get every animation. Must follow the system setting.
6. **Prices, sale prices and "Sold out" are typed into the page.** Must come from our catalogue, so they are always right and change per market.
7. **Product names are matched by Shopify handles** (for example `musk-to-dawn-1`, `sapil-cheeky-cheery-oud-…`, a typo). Our handles differ (`very-vanilla`, `berry-crush`, `sarab-sheer`). Each of the 46 products must be mapped to ours; any we don't sell must be flagged.
8. **Newsletter form only shows "Thank you"**; it saves nothing. Must use our real newsletter sign-up.
9. **The loader waits up to 5 seconds** for the 8 hero bottles before showing anything. Bad for first paint and SEO; needs a much shorter cap.
10. **No real `<h1>` for SEO** beyond the animated hero line; no product structured data. Needs our page title and SEO block.

### Only English, left to right
11. All text is typed in English inside the page; nothing for Arabic. The layout uses left/right positions and sideways moves (`x`, `translateX`, horizontal track, leader lines) that must be mirrored for Arabic.

### Heavy
12. 101 images, 7.2 MB, many 1–2 MB photos; plus GSAP (about 110 KB) and Lenis. Images must go through our image service (sizes per screen, WebP/AVIF, lazy loading).
13. The page is 42,500 px tall because of the pinned scenes (Collections alone is 16 screens of scrolling, Scent Society 7.6). On a phone that is a very long thumb journey; the design keeps it.
14. Smooth scrolling (Lenis) takes over the whole page scroll; it must be switched on only on this page and off for reduced motion.

### Fits our site? (decisions below)
15. The design brings **its own header and footer**, not the site's (no bag, account, search, language or market switch).
16. **All titles, labels, buttons and nav are uppercase** with wide tracking. On 29 Dec you asked for no all-caps on the concept page.
17. Text is in the page, not in our message files (platform rule 1) and not editable in the admin.

## 5. Plan to build it exactly

- **Where it lives:** a new Sapil home, "v2", built beside the current one. The current Sapil home is not changed.
- **Same look:** every size, colour, spacing, image, animation timing and scroll length copied from the design file, measured side by side at 1440, 768 and 375 wide.
- **Same libraries:** GSAP + ScrollTrigger + Lenis as npm packages, loaded only on this page.
- **Real data:** products, prices, stock and links from our catalogue; the design's pictures (cut-outs, campaign, ingredients, moods) copied into our files.
- **Real behaviour:** our routes, our newsletter, our market's delivery and return values, reduced motion respected, Arabic mirrored.

## 6. Decisions needed

1. Where v2 lives and how you see it.
2. Header and footer: the design's own, or our Sapil header/footer.
3. Uppercase: keep the design's uppercase exactly, or sentence case.
4. Text and pictures: fixed in code (like the policy pages), or editable in the admin.

---

## 7. Decisions taken (owner, 30 Dec 2026)

1. **Where:** Website → Page designs → **Home → Design 2**, off by default. Today's Sapil home stays Design 1.
2. **Header and footer:** the design's own, plus our search, account, bag (with count) and market pill.
3. **Uppercase:** exactly as the design.
4. **Content:** words fixed in code (`src/brands/sapil/i18n/messages/<lang>/homeV2.json`), pictures in `public/assets/sapil-v2/`;
   names, prices, sale prices and stock from our catalogue; delivery threshold and return window from the market.

## 8. What was built (landing page)

| Part | File |
|---|---|
| Home route: Design 1 or 2 per market | `src/brands/sapil/pages/home/SapilHomeRoute.tsx` (`HomeRouteView`; `/lp` pages keep `HomePageView`) |
| Products from the catalogue | `src/brands/sapil/v2/home/SapilHomeV2.tsx` |
| The page (all sections, GSAP + ScrollTrigger + Lenis) | `src/brands/sapil/v2/home/HomeV2Client.tsx` |
| The design's choices (product order, notes, collections, moods, colours) | `src/brands/sapil/v2/home/homeV2Data.ts` |
| The design's stylesheet, scoped to `.sv2` | `src/brands/sapil/v2/home/homeV2.css` |
| Page design key `home` | `src/lib/site/pageDesigns.core.ts` (Sapil carries Design 2) |
| Shop chrome steps aside on v2; footer slot | `src/brands/sapil/components/shell/SapilChrome.tsx` (`data-sapil-chrome`, `#sapil-v2-footer-slot`) |
| Poppins ExtraLight 200 (the design's thin titles), from the Sapil font kit | `src/brands/sapil/fonts.ts` |

Fixes from section 4 applied: links go to our product, collection and policy pages (same tab); prices and stock are live;
return promise uses the market's real window; reduced motion is respected (no smooth scroll, no scene animations);
newsletter uses our sign-up; the loader waits at most 2.5 s; the page keeps our SEO heading and FAQ.

Known differences from the design file: prices use the site's dirham sign (as the rest of Sapil); the "Top" button sits
above our chat button; mood "Shop …" buttons and the Oriental, Spicy and Aromatic "see all" links go to all products
(our catalogue has no such families or mood collections yet); Arabic text and right-to-left mirroring are still to do.
