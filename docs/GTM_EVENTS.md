# Shopping events for Google Tag Manager

What the website puts on the `dataLayer`, for whoever sets up the market's GTM container
(`src/lib/analytics/googleEvents.ts`).

## When they are sent

- Only when the market has a GTM container (or a GA4 id) set in the admin **and** the shopper allowed
  analytics cookies.
- Advertising tags follow Google consent mode, set from the marketing choice.
- A market with a GA4 id and no container gets the same events through `gtag`.

## Events

| `event` | When | `ecommerce` |
| --- | --- | --- |
| `view_item` | Product page, once the shopper's price is known | `value`, `currency`, `items` |
| `add_to_cart` | The server added the item to the bag | `value`, `currency`, `items` |
| `begin_checkout` | Checkout opened | `value`, `currency`, `items` |
| `purchase` | Order confirmed, once per order in a browser | `transaction_id`, `value`, `currency`, `items` |
| `search` | Search results shown | none; `search_term` is beside `event` |

Each item: `item_id` (SKU), `item_name`, `quantity`, `price` (one unit). A value or price that is not
known is left out. No email, phone, name or address is sent.

Before every event the layer is given `{ ecommerce: null }`. The page's `site_host`, `market`,
`market_country`, `currency` and `site_language` are on the layer before the first event.

## What to set up in each container

The containers on the Shopify stores fire on Shopify's `analyzify_…` events. Those do not exist on this
website, so in each market's container:

1. Add a **Custom Event** trigger for each event above.
2. Add Data Layer Variables: `ecommerce.items`, `ecommerce.value`, `ecommerce.currency`,
   `ecommerce.transaction_id`, `search_term`.
3. GA4 event tags: turn on **Send Ecommerce data** (source: Data Layer).
4. Google Ads purchase conversion: value, currency and transaction id from the variables above.
5. Do not add Meta, TikTok or Snapchat tags: the website sends those itself, and a second copy counts
   every sale twice.
6. Check with **Preview** (Tag Assistant) on the new website, then publish.

This needs **Edit and Publish** access to the containers. While a market still runs on Shopify, keep its
old triggers; add the new ones beside them.

## Where a container is set

Admin → Settings → Integrations, per market: the GTM container id or the GA4 measurement id.
