# Shopify Metafields Recipes: metafields and metaobjects examples in Liquid for Online Store 2.0

Shopify Metafields Recipes is a free, open-source set of copy-paste Shopify metafields and metaobjects recipes in Liquid for Online Store 2.0 themes such as Dawn: size charts, product specifications tables, per-product FAQs, ingredients, store locations, testimonials, related products, delivery estimates and cash on delivery (COD) notes. Each recipe comes with the exact metafield and metaobject definitions, a ready section or snippet with schema JSON, and a step-by-step guide. Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).

```bash
git clone https://github.com/asimcreative/shopify-metafields-recipes.git
```

[![CI](https://github.com/asimcreative/shopify-metafields-recipes/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/shopify-metafields-recipes/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Shopify Online Store 2.0](https://img.shields.io/badge/Shopify-Online%20Store%202.0-95bf47.svg)](https://shopify.dev/docs/storefronts/themes) [![Liquid](https://img.shields.io/badge/Liquid-sections%20%26%20snippets-7ab55c.svg)](https://shopify.dev/docs/api/liquid) [![No apps needed](https://img.shields.io/badge/apps-none%20needed-success.svg)](#faq)

Metafields and metaobjects let merchants manage product content without editing theme code, but most tutorials stop at `{{ product.metafields.custom.x }}`. These recipes go further: which **type** to pick, how to read **lists** and **references**, how to fall back when a field is empty, how to keep the markup **accessible**, and how to add **structured data** without duplicating content.

## Recipes

| Recipe | Uses | Files |
| --- | --- | --- |
| [Size chart](recipes/size-chart.md) | `size_chart` metaobject with a CSV table, product reference, store-wide fallback | `snippets/mfr-size-chart.liquid` |
| [Product specs table](recipes/product-specs.md) | Product and variant metafields, `Label: Value` lines, dynamic-source blocks | `sections/mfr-product-specs.liquid` |
| [Product FAQs](recipes/product-faqs.md) | `faq` metaobject list per product, store-wide `metaobject_list` fallback, FAQPage JSON-LD | `sections/mfr-product-faqs.liquid` |
| [Ingredients and allergens](recipes/ingredients.md) | `ingredient` metaobject cards, list with preset choices, rich text | `sections/mfr-ingredients.liquid` |
| [Store locations](recipes/store-locations.md) | `store_location` metaobject, city filter, call / WhatsApp / directions, Store JSON-LD | `sections/mfr-store-locations.liquid` |
| [Testimonials](recipes/testimonials.md) | `testimonial` metaobject with a rating field and product reference | `sections/mfr-testimonials.liquid`, `snippets/mfr-testimonial-card.liquid` |
| [Related products](recipes/related-products.md) | Product list metafield with Product Recommendations API fallback | `sections/mfr-related-products.liquid`, `snippets/mfr-product-card.liquid` |
| [Delivery estimates](recipes/delivery-estimates.md) | Working-day date range, dispatch cut-off shop metafield, `delivery_zone` metaobject table | `snippets/mfr-delivery-estimate.liquid`, `snippets/mfr-delivery-zones.liquid` |
| [Cash on delivery notes](recipes/cod-notes.md) | Boolean and text product metafields, COD fee and limit shop metafields, cart warnings | `snippets/mfr-cod-note.liquid` |

## Features

- **Definitions included.** Every recipe has a [`definitions/*.json`](definitions) file with the namespace, key, type, validations and storefront access to create, in the shape of the Admin GraphQL inputs.
- **Sections with valid schema JSON.** Settings, `metaobject_list` pickers, blocks, presets and `enabled_on`, checked automatically.
- **Safe output.** Merchant text goes through `escape`, rich text through `metafield_tag`, JSON-LD through `json`.
- **Fast images.** `image_url` with `widths` and `sizes`, `loading="lazy"`, fixed aspect ratios to avoid layout shift.
- **Accessible.** Native `<dialog>` and `<details>`, real tables with `scope`, focus styles, status messages, 44px touch targets.
- **Empty-safe.** Nothing prints when a product has no data, and the theme editor shows a hint instead (`request.design_mode`).
- **Scoped.** Every file and CSS class starts with `mfr-`, so nothing clashes with your theme.
- **Made for COD markets.** Examples for Pakistan: PKR amounts, Karachi / Lahore / Islamabad delivery zones, WhatsApp buttons, COD limits.

## Installation

1. In Shopify admin, **Online Store > Themes > ... > Duplicate** your theme and work on the copy.
2. Open the recipe guide and create its definitions under **Settings > Custom data** (turn on **Storefronts** access for metaobjects).
3. On the copy, **... > Edit code**. Add a new section or snippet with the same file name and paste the file from this repository.
4. Add the section in the theme editor, or render the snippet where the guide says.

With Shopify CLI:

```bash
git clone https://github.com/asimcreative/shopify-metafields-recipes.git
cp shopify-metafields-recipes/sections/mfr-*.liquid your-theme/sections/
cp shopify-metafields-recipes/snippets/mfr-*.liquid your-theme/snippets/
cd your-theme && shopify theme dev
```

## Usage examples

```liquid
{%- comment -%} Product page, e.g. a Custom Liquid block in Dawn's product information section {%- endcomment -%}
{% render 'mfr-size-chart', product: product, fallback_handle: 'kurta-sizes' %}
{% render 'mfr-delivery-estimate', product: product, min_days: 2, max_days: 5 %}
{% render 'mfr-cod-note', product: product %}

{%- comment -%} Cart page or cart drawer {%- endcomment -%}
{% render 'mfr-cod-note', context: 'cart' %}

{%- comment -%} Shipping policy or FAQ page {%- endcomment -%}
{% render 'mfr-delivery-zones', heading: 'Delivery across Pakistan' %}
```

Sections (**Product specs**, **Product FAQs**, **Ingredients**, **Store locations**, **Testimonials**, **Related products**) are added from **Customize > Add section**.

## Create definitions with GraphQL

Clicking through **Settings > Custom data** is fine for one store. For several stores, print the Admin GraphQL mutations and run them in the Shopify GraphiQL app:

```bash
npm run graphql -- product-faqs
npm run graphql -- --all
```

The output creates metaobject definitions first, then shows a `metaobjectDefinitionByType` query for each referenced type, then the metafield definitions. Replace placeholders such as `<FAQ_DEFINITION_ID>` with the returned ID.

## Checks

```bash
npm test
```

The only dependency is [LiquidJS](https://liquidjs.com/), for tests (`npm install` first). `npm test` runs the unit tests (`node --test`), which include rendering `mfr-delivery-estimate` and `mfr-cod-note` with LiquidJS at fixed dates and with sample carts, and then `scripts/check.mjs`, which verifies that:

- every Liquid file has a usage header listing the metafields it reads;
- Liquid block tags are balanced (`if`/`endif`, `for`/`endfor`, `case`/`when`, `capture`, including lines inside `{% liquid %}`), output tags are closed and `{% include %}` is not used;
- every section has exactly one `{% schema %}` that **parses as JSON** and follows basic rules (ids, labels, range steps, select defaults, `metaobject_type`, preset block types);
- every `definitions/*.json` file parses and uses real Shopify metafield types, owner types, keys and `PUBLIC_READ` storefront access;
- every metafield and metaobject the Liquid reads is defined, and every definition is used;
- every fenced `liquid` and `json` code sample in the docs is valid, and relative links and anchors resolve.

## Theme compatibility

- Written for **Online Store 2.0** themes and tested against the structure of **Dawn** and Dawn-based themes. CSS uses Dawn's `--color-foreground` / `--color-background` variables with fallbacks, so it adapts to color schemes and still works elsewhere.
- Sections use `{% stylesheet %}` and `{% javascript %}` so their assets are bundled once. Snippets use small inline `<style>` blocks.
- Only documented Liquid objects and filters are used. No apps, no external scripts.

## FAQ

### Do I need an app for metafields or metaobjects?

No. Definitions are created in **Settings > Custom data** and content is edited in the product page or **Content > Metaobjects**, on every Shopify plan.

### Why does my metaobject show nothing on the storefront?

The definition needs **Storefronts** access turned on, and entries must be **Active**. The checker enforces `PUBLIC_READ` in the definitions for this reason.

### Should I use the `custom` namespace or my own?

`custom` is what the admin uses by default and what the theme editor shows in dynamic sources. If you change it, update the Liquid and the definitions file; the checker will tell you if they disagree.

### Are these recipes free, and can I use them in a theme for sale?

Yes. They are free and MIT licensed, so you can use them in client themes and themes for sale. Keep the `mfr-` prefix or rename consistently.

### How do I add a size chart to Shopify products without an app?

Create the `size_chart` metaobject and the `custom.size_chart` product metafield from the [size chart recipe](recipes/size-chart.md), then render `snippets/mfr-size-chart.liquid` on the product page. It shows the chart as a real HTML table in a native `<dialog>` popup, with an optional store-wide fallback chart.

### Are metafields translatable?

Text metafields and metaobject entries can be translated with Shopify's Translate & Adapt app, including Urdu.

## Contributing

Issues and pull requests are welcome. Run `npm test` before opening a pull request; new recipes need a guide in `recipes/`, a definitions file and Liquid that passes the checker.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem

Built by [Asim Saleem](https://www.asimsaleem.dev). Shopify, Liquid and Dawn are trademarks of Shopify Inc.; this project is not affiliated with Shopify.
