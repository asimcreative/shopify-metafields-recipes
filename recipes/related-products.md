# Shopify related products with a metafield (hand-picked + automatic)

Hand-pick "You may also like" products per product with a product list metafield, and fall back to Shopify's automatic product recommendations when nothing is picked. One section, both sources, no app.

Files: [`sections/mfr-related-products.liquid`](../sections/mfr-related-products.liquid), [`snippets/mfr-product-card.liquid`](../snippets/mfr-product-card.liquid), [`definitions/related-products.json`](../definitions/related-products.json)

## What you get

- A product metafield `custom.related_products` (list of products, max 12).
- Hand-picked products rendered on the server, in the order you chose. The current product and sold-out picks are skipped.
- Automatic fallback: the Product Recommendations API, loaded only when the section scrolls near the screen. Pick **related** or **complementary** intent.
- A small, responsive product card with `srcset` images, sale and sold-out labels.

## 1. Create the metafield definition

**Settings > Custom data > Products > Add definition**

| Name | Namespace and key | Type |
| --- | --- | --- |
| Related products | `custom.related_products` | Product, **List of products**, max 12 |

## 2. Pick products

Open a product, scroll to **Metafields > Related products** and choose products. For "complete the look" sets (kurta + trouser + dupatta), pick the other pieces of the set on each piece.

## 3. Add the section

Copy the section and the card snippet into your theme. In the theme editor open **Products > Default product**, hide or remove Dawn's **Product recommendations** section and **Add section > Related products**.

## How it works

```liquid
{%- if recommendations.performed? -%}
  {%- for item in recommendations.products -%}
    {% render 'mfr-product-card', product: item %}
  {%- endfor -%}
{%- elsif product.metafields.custom.related_products.value != blank -%}
  {%- for item in product.metafields.custom.related_products.value -%}
    {% render 'mfr-product-card', product: item %}
  {%- endfor -%}
{%- endif -%}
```

1. On the product page, `recommendations.performed?` is false. If the metafield has products that can be shown they are rendered straight away.
2. If it is empty, or every pick is skipped (sold out, or the current product), the section outputs `<mfr-related-products data-url="...">`. The URL is `routes.product_recommendations_url` with `section_id`, `product_id`, `limit` and `intent`.
3. When the element comes within 400px of the screen, it fetches that URL. Shopify renders the same section again, this time with `recommendations.performed?` true, and the element swaps in the returned list.
4. If nothing comes back, the element removes itself, so there is no empty heading.

Using `routes.product_recommendations_url` keeps the request correct on stores with several languages or markets (`/ur/recommendations/products`, `/en-ae/...`).

## FAQ

**Where do automatic recommendations come from?** Shopify's own algorithm (based on purchase history and product descriptions). In the free Search & Discovery app you can add manual related and complementary products; the API returns those first.

**Why are there no recommendations on a brand new store?** The algorithm needs order history. Hand-pick products with the metafield until it has enough data.

**Can I use my theme's product card?** Yes. Replace `{% render 'mfr-product-card', product: item %}` with your theme's card, for example Dawn's `{% render 'card-product', card_product: item, media_aspect_ratio: 'square' %}`.

**Do unpublished products show up?** No. Products that are not published on the Online Store are not returned by the metafield value or the recommendations.
