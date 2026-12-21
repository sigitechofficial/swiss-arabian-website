# Handover for Zeeshan: Swiss Arabian storefront, 17 December 2026

What was done today, what state it is in, and what to do next. UAE (URD1), Swiss Arabian brand only. Nothing here touches Sapil code or production.

## At a glance

| Work | State |
|---|---|
| Taller category tiles on the home page | On `main`, live on Azure dev |
| Tabby message disappearing, fixed | On `main`, live on Azure dev |
| Pay-later lines above "Add to bag", delivery lines below | On `main`, live on Azure dev |
| Gift icon fix (bag and checkout) | On `main`, live on Azure dev |
| Plans and customer reviews scroll in one row | On the website branch only. Waiting for the owner's OK |
| Admin product list skipping products | On the backend branch only |

Branches:

- Website: `fix/swiss-ui-fixes`. It holds `main` plus the scrolling rows and these notes.
- Backend: `fix/market-scent-notes-on-cards` (commit `ce8fac10a`).

## Live on Azure dev

Site: https://ca-swissarabian-website-dev.greenbush-d5b07575.uaenorth.azurecontainerapps.io/

| App | Version |
|---|---|
| Website (Swiss and Sapil) | `810c2eab` |
| Backend | `8db5f03e4` |
| Admin | `9e05040b` |

The backend's `main` is newer than what is on Azure, and has new database migrations.

**Category tiles (`b736499d`)**: tiles whose picture carries its own title are 540px tall on desktop instead of 416px. Phones and tablets did not change. The shape is set in `collectionCardArtwork`.

## Website changes made today

### 1. Tabby message disappeared after a few seconds (live, `8ae2498c`)

- **Problem:** the message showed on the product page, then vanished after about 4 seconds.
- **Cause:** we hide the space when Tabby shows nothing. Tabby now draws inside a shadow root, which `textContent` cannot read, so we hid a working message.
- **Fix:** the check reads shadow roots too. It still closes the space when Tabby really shows nothing, and opens it again if Tabby answers late (up to 20 seconds).
- **File:** `src/features/payments/tabby/TabbyPromoSnippet.tsx`. The bag uses the same component.
- **Checked on Azure:** the message stays on the product page and in the bag.
- **Sapil:** it uses the same component, so it got the fix too. Nobody has looked at it on the Sapil site yet.
- **When testing:** Tabby only loads when the page is really on screen. In a hidden or background tab the space stays empty.

### 2. Pay-later lines on the product page (live, `b8aa1ab2`)

- **Order now:** price, Tabby, Tamara, quantity and "Add to bag", delivery lines (order today, free delivery, free returns), offers.
- **Tamara:** the tall "Pay in 4" card is gone. Tamara is now one slim line like Tabby's. It uses Tamara's official widget when the market has a Tamara public key. Without a key, or if the widget cannot load, it shows our own line with a "Learn more" window.
- **To switch Tamara on later:** no website change is needed. Set Tamara up for the market in the backend, with its public key, and the line appears.
- **Order limits:** the backend sends the smallest and largest order each provider accepts, but the website was dropping those values. They now work, so a line is hidden for a price outside the limits.
- **Files:** `PdpBuyBox.tsx`, `PdpInstalments.tsx`, `src/lib/site/siteIntegrations.ts`.

### 3. Gift icon shrank to a dot (live, `615d7e59`)

- **Cause:** a long gift name on two lines squeezed the icon.
- **Fix:** it keeps its size and lines up with the first line of text.
- **File:** `src/features/promotions/components/PromotionProgressRail.tsx`.

### 4. Plans and reviews scroll (branch only, `cb013bb9`)

- Three cards across on desktop. Phones and tablets swipe, with the next card peeking in. Arrows show only when there are more cards than fit. Works right to left.
- Shared pieces: `RailArrows.tsx` and `cardRail` in `src/styles/landingChrome.ts`.
- The plan picker on `/subscriptions` did not change: all plans stay visible so shoppers can compare.
- Also fixed the broken tick marks on plan cards in Arabic.

## On the backend branch

`ce8fac10a`: many products share the same "updated" time, so the admin product list repeated some and skipped others between pages. The product id now settles the order. Its own tests and the pre-push build check pass. The full backend test run has **not** been done on it.

## Local test data added today

These exist only in the local database (`sapil_brand_main`), not on Azure:

- Three demo plans: Shaghaf Discovery (AED 89), Shaghaf Signature (AED 189), Destinations (AED 299).
- A customer reviews section on the UAE English home page, showing real reviews.
- The older plan "QA D365 Monthly" has active test subscriptions. Please leave it.

## Tests

- All 3,655 website tests passed on the release. Two subscription page files from another branch were then merged in, and the related 1,574 tests passed again before it went live.
- Checked in the browser: desktop, phone, and tablet in Arabic.
- Tamara was checked in a preview with made-up settings, because no market has Tamara yet. Its official widget has **not** been seen with a real key.

## What to do next

1. Wait for the owner's OK on the scrolling plans and reviews. Then run the full website tests on `fix/swiss-ui-fixes`, merge to `main` (fast-forward only) and release.
2. Run the full backend tests on `ce8fac10a`, merge it, and release the backend with its migrations.
3. GitHub Actions is blocked by billing, so releases are done with the Azure command line: build the image, run the migration job if there are new migrations, then update the app.
4. Other sessions also push to `main` and release. Fetch right before you push, and check which version is live before you update an app.

## Known and still open

- **Admin home page editor, two small faults:**
  - Adding a reviews section with "Real reviews" does nothing, with no message, until the blank typed quote is removed first.
  - A section that is off for all markets cannot be switched on for one market.
- **Arabic:** the new arrow labels ("Previous plan", "Next review" and so on) need Arabic and French wording. They are listed in `src/lib/i18n/translations-pending.json`.
- **Pull requests waiting for you:** backend #40 (order list and order page) needs your review. Backend #41 and #42 and website #24 are also open.

## Rules to keep

- Do not change `src/brands/sapil`; that work runs in other branches.
- All shopper text goes in `src/messages`. Run `npm run i18n:check` before committing. Do not machine-translate.
- Production is not part of any of this.

## Later on 17 Dec: local only, not on GitHub or Azure

Website branch `fix/swiss-ui-fixes`; backend branch `fix/market-scent-notes-on-cards` (also in local backend main). Push and release only after the owner says yes.

- **Delivery "Free" under the limit:** a signed-in shopper's page load answered with saved totals. The backend now re-totals the bag (`createCart`), and the website keeps the bar and the delivery price on one reading of the bag. Both parts are needed.
- **Admin "Paid with: Not recorded" (Paymob):** the reader missed the stored message's wrapper. New payments also keep the last 4 digits. "Fee unknown" no longer shows for a gateway that never reports a fee. Older payments can be filled with `src/modules/payments/paid-with/ops/paid-with-backfill.cli.ts` (card type only, no digits).
- **Free gift:** drawn like the Delivery line; "Choose your free gift" / "Change gift" opens a grid. The offers answer now reads the chosen gift. Admin setting: the offer's "Gift selection mode".
- **Bag:** gift card opens from "+ Redeem a gift card"; "Don't miss this" sits above the items; one look for the delivery line.
- **Payment badges:** `public/assets/payments/badges/` (MIT, activemerchant/payment_icons). Not placed on any page yet.
- **Content needed:** Arabic and French for `promotions.giftCard.redeem`.
