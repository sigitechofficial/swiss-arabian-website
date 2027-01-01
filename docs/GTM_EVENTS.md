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
| `view_item_list` | Products of a collection, category, the shop page or search results came on the page. Scrolling to more products sends only the new ones | `item_list_id`, `item_list_name`, `items` |
| `select_item` | A product was opened from one of those lists | `item_list_id`, `item_list_name`, `items` (one) |
| `view_item` | Product page, once the shopper's price is known | `value`, `currency`, `items` |
| `add_to_cart` | The server added the item to the bag, or added units | `value`, `currency`, `items` |
| `remove_from_cart` | The server took the item or some units out; `quantity` is what was taken out | `value`, `currency`, `items` |
| `view_cart` | The bag page or the side cart opened, once the server priced the bag. Once per bag for each of the two until the page is loaded again | `value`, `currency`, `coupon`, `items` |
| `begin_checkout` | Checkout opened | `value`, `currency`, `coupon`, `items` |
| `add_shipping_info` | The shopper picked a delivery method, or placed the order with the one already chosen | as `begin_checkout`, and `shipping_tier` |
| `add_payment_info` | The shopper placed the order and the server accepted the details, just before the order is made | as `begin_checkout`, and `payment_type` |
| `purchase` | Order confirmed, once per order in a browser | `transaction_id`, `value`, `currency`, `tax`, `shipping`, `coupon`, `items` |
| `search` | Search results shown | none; `search_term` is beside `event` |
| `generate_lead` | A form was sent | none; `form_id` is beside `event` |

Each item: `item_id` (SKU), `item_name`, `quantity`, `price` (one unit). In a list: `item_id`, `item_name` and `index`
(its place, from 0), without a price. A value or price that is not known is left out. No email, phone, name or address is sent.

- `item_list_id` is the collection's address name, `products` for the shop page, or `search_results`: the same in every language.
  `item_list_name` is in the page's language.
- `shipping_tier` and `payment_type` are the method's code (`standard_delivery`, `cash_on_delivery`), the same in every language.
  `payment_type` is missing when a gift card, points or store credit cover the whole order.
- The checkout is one page. So `add_shipping_info` and `add_payment_info` can come together when the shopper keeps the
  delivery method that was already chosen. Each is sent once per checkout and method.
- `value` is the order total with tax and delivery. `tax` and `shipping` are the order's own amounts; 0 is sent as 0.
- `coupon` holds the codes used, joined with a comma; it is missing when there is none. Automatic offers have no code.

Before every event the layer is given `{ ecommerce: null }`. The page's `site_host`, `market`,
`market_country`, `currency` and `site_language` are on the layer before the first event.

## What to set up in each container

The containers on the Shopify stores fire on Shopify's `analyzify_…` events. Those do not exist on this
website, so in each market's container:

1. Add a **Custom Event** trigger for each event above.
2. Add Data Layer Variables: `ecommerce.items`, `ecommerce.value`, `ecommerce.currency`,
   `ecommerce.transaction_id`, `ecommerce.tax`, `ecommerce.shipping`, `ecommerce.coupon`, `search_term`.
3. GA4 event tags: turn on **Send Ecommerce data** (source: Data Layer).
4. Google Ads purchase conversion: value, currency and transaction id from the variables above.
5. Do not add Meta, TikTok or Snapchat tags: the website sends those itself, and a second copy counts
   every sale twice.
6. Check with **Preview** (Tag Assistant) on the new website, then publish.

This needs **Edit and Publish** access to the containers. While a market still runs on Shopify, keep its
old triggers; add the new ones beside them.

## Where a container is set

Admin → Settings → Integrations, per market: the GTM container id or the GA4 measurement id.
