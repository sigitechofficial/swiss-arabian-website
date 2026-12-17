# Handover for Zeeshan: Swiss Arabian storefront, 17 December 2026

What was done today, what state it is in, and what to do next. UAE (URD1), Swiss Arabian brand only. Nothing here touches Sapil code or production.

## At a glance

| Work | State |
|---|---|
| Taller category tiles on the home page | On `main`, live on Azure dev |
| Today's release of website, backend and admin | Live on Azure dev |
| Plans and customer reviews scroll in one row | On branch, not on `main` or Azure |
| Gift icon fix (bag and checkout) | On branch, not on `main` or Azure |
| Tabby message disappearing, fixed | On branch, not on `main` or Azure |
| Pay-later lines above "Add to bag", delivery lines below | On branch, not on `main` or Azure |
| Admin product list skipping products | Backend branch, not on `main` or Azure |

Branches:

- Website: `fix/swiss-ui-fixes`. Up to date with `main` at `48403d69`.
- Backend: `fix/market-scent-notes-on-cards`, one commit ahead of `main` (`ce8fac10a`).

## Live on Azure dev

Site: https://ca-swissarabian-website-dev.greenbush-d5b07575.uaenorth.azurecontainerapps.io/

| App | Version released this morning |
|---|---|
| Website | `b736499d` |
| Backend | `8db5f03e4`, with 2 database migrations |
| Admin | `9e05040b` |

`main` has moved since then in the website and backend. Those newer commits are not on Azure yet.

**Category tiles (`b736499d`)**: tiles whose picture carries its own title are 540px tall on desktop instead of 416px. Phones and tablets did not change. The shape is set in `collectionCardArtwork`.

## On the website branch, waiting for release

### 1. Tabby message disappeared after a few seconds (`e9e5f0f1`)

- **Problem:** the message showed on the product page, then vanished after about 4 seconds.
- **Cause:** we hide the space when Tabby shows nothing. Tabby now draws inside a shadow root, which `textContent` cannot read, so we hid a working message.
- **Fix:** the check reads shadow roots too. It still closes the space when Tabby really shows nothing, and opens it again if Tabby answers late (up to 20 seconds).
- **File:** `src/features/payments/tabby/TabbyPromoSnippet.tsx`. The bag uses the same component.
- **Note:** Azure dev still has this bug until the next release.

### 2. Pay-later lines on the product page (latest `feat(pdp)` commit)

- **Order now:** price, Tabby, Tamara, quantity and "Add to bag", delivery lines (order today, free delivery, free returns), offers.
- **Tamara:** the tall "Pay in 4" card is gone. Tamara is now one slim line like Tabby's. It uses Tamara's official widget when the market has a Tamara public key. Without a key, or if the widget cannot load, it shows our own line with a "Learn more" window.
- **To switch Tamara on later:** no website change is needed. Set Tamara up for the market in the backend, with its public key, and the line appears.
- **Order limits:** the backend sends the smallest and largest order each provider accepts, but the website was dropping those values. They now work, so a line is hidden for a price outside the limits.
- **Files:** `PdpBuyBox.tsx`, `PdpInstalments.tsx`, `src/lib/site/siteIntegrations.ts`.

### 3. Gift icon shrank to a dot (`bc72aebe`)

- **Cause:** a long gift name on two lines squeezed the icon.
- **Fix:** it keeps its size and lines up with the first line of text.
- **File:** `src/features/promotions/components/PromotionProgressRail.tsx`.

### 4. Plans and reviews scroll (`cb013bb9`)

- Three cards across on desktop. Phones and tablets swipe, with the next card peeking in. Arrows show only when there are more cards than fit. Works right to left.
- Shared pieces: `RailArrows.tsx` and `cardRail` in `src/styles/landingChrome.ts`.
- The plan picker on `/subscriptions` did not change: all plans stay visible so shoppers can compare.
- Also fixed the broken tick marks on plan cards in Arabic.

## On the backend branch

`ce8fac10a`: many products share the same "updated" time, so the admin product list repeated some and skipped others between pages. The product id now settles the order. Its own tests pass (38). The full backend test run has **not** been done on it.

## Local test data added today

These exist only in the local database (`sapil_brand_main`), not on Azure:

- Three demo plans: Shaghaf Discovery (AED 89), Shaghaf Signature (AED 189), Destinations (AED 299).
- A customer reviews section on the UAE English home page, showing real reviews.
- The older plan "QA D365 Monthly" has active test subscriptions. Please leave it.

## Tests

- Before the product page change: all 3,630 website tests passed, with type check and lint clean.
- After the product page change: the related tests and the type check pass. **The full run still has to be done.**
- Checked in the browser: desktop, phone, and tablet in Arabic. Tamara was checked in a preview with made-up settings, because no market has Tamara yet. Its official widget has **not** been seen with a real key.

## What to do next

1. Run the full website tests on `fix/swiss-ui-fixes`.
2. Merge it to `main` (fast-forward only) and release to Azure dev. GitHub Actions is blocked by billing, so releases are done with the Azure command line: build the image, run the migration job if there are new migrations, then update the app.
3. On Azure, open a UAE product page and wait 10 seconds. The Tabby message must stay. Check the bag too.
4. Run the full backend tests, then merge and release `ce8fac10a`.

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
