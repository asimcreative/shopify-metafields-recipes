# Shopify estimated delivery date with metafields

Show "Estimated delivery: Fri, 18 Dec - Tue, 22 Dec" on the product page, with per-product delivery times, a same-day dispatch cut-off and Sundays skipped. Add a delivery times table by city (Karachi, Lahore, Islamabad, other cities) managed as metaobjects.

Files: [`snippets/mfr-delivery-estimate.liquid`](../snippets/mfr-delivery-estimate.liquid), [`snippets/mfr-delivery-zones.liquid`](../snippets/mfr-delivery-zones.liquid), [`definitions/delivery-estimates.json`](../definitions/delivery-estimates.json)

## What you get

- A date range computed in Liquid, counted in **working days**, with Sundays skipped (optional).
- Per-product overrides for made-to-order or imported products: `custom.delivery_min_days` and `custom.delivery_max_days`.
- A store-wide **dispatch cut-off hour** in a shop metafield: order after 3 pm and the count starts tomorrow. An order on a skipped Sunday also counts from Monday, because nothing ships that day.
- A **Delivery zone** metaobject and a table snippet: delivery time, fee and COD availability per city.
- `<time datetime="...">` elements for machine-readable dates.

## 1. Create the definitions

**Settings > Custom data > Products**

| Name | Namespace and key | Type |
| --- | --- | --- |
| Delivery: minimum working days | `custom.delivery_min_days` | Integer, min 0, max 60 |
| Delivery: maximum working days | `custom.delivery_max_days` | Integer, min 0, max 60 |

**Settings > Custom data > Shop** (called "Store" in some admin versions)

| Name | Namespace and key | Type |
| --- | --- | --- |
| Same-day dispatch cut-off hour | `custom.dispatch_cutoff_hour` | Integer, min 0, max 23 |

Set the shop value with **Content > Metafields** or with the Admin API. Example: `15` means orders after 3 pm (store time zone) ship the next day.

**Settings > Custom data > Metaobjects**: `Delivery zone`, type `delivery_zone`, **Storefronts** access on.

| Field name | Key | Type |
| --- | --- | --- |
| Zone name | `name` | Single line text (required) |
| Cities or areas | `areas` | Multi-line text |
| Minimum working days | `min_days` | Integer (required) |
| Maximum working days | `max_days` | Integer (required) |
| Delivery fee | `fee` | Decimal, store currency |
| Cash on delivery available | `cod_available` | True or false |

## 2. Example zones for Pakistan

| Zone name | Areas | Min | Max | Fee | COD |
| --- | --- | --- | --- | --- | --- |
| Karachi | | 1 | 2 | 150 | true |
| Lahore and Islamabad | Lahore, Islamabad, Rawalpindi | 2 | 3 | 200 | true |
| Other cities | Every other city in Pakistan | 3 | 5 | 250 | true |
| Remote areas | Gilgit-Baltistan, AJK | 5 | 8 | 350 | false |

Use your courier's real service levels.

## 3. Render the snippets

Copy both snippets into your theme. Under the price or buy buttons (Dawn: a **Custom Liquid** block in the product information section):

```liquid
{% render 'mfr-delivery-estimate', product: product, min_days: 2, max_days: 5 %}
```

On the shipping policy page, an FAQ answer or a page template:

```liquid
{% render 'mfr-delivery-zones', heading: 'Delivery across Pakistan' %}
```

## How it works

```liquid
{%- assign now = 'now' | date: '%s' | plus: 0 -%}
{%- assign day = now -%}
{%- assign counted = 0 -%}
{%- for i in (1..90) -%}
  {%- assign day = day | plus: 86400 -%}
  {%- assign weekday = day | date: '%w' -%}
  {%- if weekday == '0' -%}{%- continue -%}{%- endif -%}
  {%- assign counted = counted | plus: 1 -%}
  {%- if counted == 5 -%}{%- break -%}{%- endif -%}
{%- endfor -%}
{{ day | date: '%a, %d %b' }}
```

- `'now' | date: '%s'` is the Unix timestamp when the page was rendered; adding `86400` moves one day forward. The `date` filter accepts timestamps and uses the store's time zone.
- `%w` is the weekday number (`0` is Sunday). The loop counts working days only and stops at the maximum.
- The minimum and maximum come from the product metafields first, then the `min_days` / `max_days` parameters, then 2 and 5.
- Zone fees are plain numbers in the store currency; `times: 100 | round | money` turns them into a formatted price like the rest of the store.

## FAQ

**The date is a day off near midnight.** Check **Settings > General > Store time zone**. Shopify may also serve a cached page rendered a few minutes earlier, which is why this recipe works in days, not hours.

**Can I skip public holidays (Eid, 14 August)?** Liquid has no holiday calendar. Add a list date metafield on the shop with holiday dates and `continue` when `day | date: '%Y-%m-%d'` is in that list, or simply raise `max_days` during holiday weeks.

**Can I show the estimate for the customer's city?** The storefront does not know the city before checkout. Show the zones table next to the estimate, or ask customers to check the table.

**Does it change the real shipping rates?** No. Checkout rates and delivery dates come from **Settings > Shipping and delivery**. Keep this content in sync with them.
