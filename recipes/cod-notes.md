# Shopify cash on delivery (COD) note with metafields

Tell customers clearly whether they can pay cash on delivery, before they reach checkout. One snippet shows the COD note, fee and order limit on the product page, marks prepaid-only products, and warns in the cart when an order is over the COD limit. Built for Pakistan and other COD-heavy markets.

Files: [`snippets/mfr-cod-note.liquid`](../snippets/mfr-cod-note.liquid), [`definitions/cod-notes.json`](../definitions/cod-notes.json)

## What you get

- Product page: "**Cash on delivery available** - Rs.100.00 COD fee, orders up to Rs.50,000.00".
- Prepaid-only products (`custom.cod_available` = false): "Online payment only for this item."
- A custom note per product (`custom.cod_note`), e.g. "COD available in Karachi only".
- Cart: lists items that need online payment, or warns that the total is above the COD limit.
- A shop-level master switch to hide every note during prepaid-only campaigns.

## 1. Create the definitions

**Settings > Custom data > Products**

| Name | Namespace and key | Type |
| --- | --- | --- |
| Cash on delivery available | `custom.cod_available` | True or false |
| Cash on delivery note | `custom.cod_note` | Single line text, max 160 |

**Settings > Custom data > Shop**

| Name | Namespace and key | Type |
| --- | --- | --- |
| Cash on delivery enabled | `custom.cod_enabled` | True or false |
| Cash on delivery fee | `custom.cod_fee` | Decimal |
| Cash on delivery order limit | `custom.cod_max_order` | Decimal |

Amounts are plain numbers in your store currency (for PKR: `100`, `50000`). Empty `cod_available` counts as available, so you only need to touch prepaid-only products.

## 2. Render the snippet

Copy `snippets/mfr-cod-note.liquid` into your theme. On the product page, near the buy buttons:

```liquid
{% render 'mfr-cod-note', product: product %}
```

In the cart (Dawn: `sections/main-cart-footer.liquid` above the checkout button, and `snippets/cart-drawer.liquid`):

```liquid
{% render 'mfr-cod-note', context: 'cart' %}
```

## How it works

```liquid
{%- assign fee = shop.metafields.custom.cod_fee.value | default: 0 | times: 100 | round -%}
{%- assign max = shop.metafields.custom.cod_max_order.value | default: 0 | times: 100 | round -%}
{%- if product.metafields.custom.cod_available.value == false -%}
  Online payment only for this item.
{%- elsif max > 0 and cart.total_price > max -%}
  Cash on delivery is available for orders up to {{ max | money }}.
{%- endif -%}
```

- Liquid prices (`cart.total_price`, `product.price`) are in the smallest currency unit, so decimal amounts are multiplied by 100 and rounded before comparing or formatting with `money`.
- `== false` is used on purpose: an empty boolean metafield is `nil`, which is not `false`, so products you never touched stay COD-eligible.
- In the cart, product titles that need online payment are collected into a string, split and de-duplicated with `uniq`.

## FAQ

**Does this turn COD on or off at checkout?** No. Liquid cannot change checkout payment methods. Enable **Cash on Delivery (COD)** under **Settings > Payments > Manual payment methods**. To actually block COD for some products or totals you need a payment customization (Shopify Functions, available on Shopify Plus and through apps). This snippet keeps customers informed so they are not surprised at checkout.

**How do I charge the COD fee?** Shopify does not add a fee per payment method. Common options: include it in shipping rates, add a "COD fee" product to the cart, or use a checkout app. Show the fee here so customers know in advance.

**My store sells in several currencies.** The fee and limit are in the store currency, while `cart.total_price` is in the customer's currency. Use this on a single-currency store (typical for local COD), or store per-market values.

**Can the note be in Urdu?** Pass a translated `text` parameter, translate the `cod_note` metafield with Translate & Adapt, or use your theme's locale files: `{% assign cod_text = 'products.cod.available' | t %}` and then pass `text: cod_text` (render parameters cannot take filters).
