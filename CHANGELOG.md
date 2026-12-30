# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- `mfr-related-products`: when every hand-picked product was sold out (with "Hide sold out" on, the default) or was the current product, the section disappeared. It now loads Shopify's recommendations, as it does when nothing is picked.
- Docs: the size chart recipe's "How it works" example now checks `fallback_handle != blank` and escapes each cell, as the snippet does. Before, the example printed cells without `escape`, right above a note saying every cell is escaped. The FAQ recipe now names the same filters as the section (`strip_html | strip | json`).

### Added

- Tests that render `mfr-delivery-estimate` and `mfr-cod-note` with LiquidJS (a new dev dependency), so their output is checked and not only their syntax: the delivery range on weekdays, after the cut-off, on a Sunday and with `skip_sundays: false`; the COD note on product pages and in the cart, including the prepaid-only list and the order limit. Both bugs fixed in 1.1.0 fail these tests.

## 1.1.0 - 2026-12-21

### Added

- `npm run check` now rejects a definition whose numeric `min` is above its `max` (or `list.min` above `list.max`), and a `list.min` or `list.max` that is not a whole number. Date limits are not compared as numbers.

### Fixed

- `mfr-delivery-estimate`: with Sundays skipped, an order placed on a Sunday before the dispatch cut-off was treated as shipped the same day, so its estimate was a day earlier than the same order placed that evening. It is now counted from Monday, like an order after the cut-off.
- `mfr-cod-note` in the cart: a prepaid-only product with a `|` in its title, such as "Kurta | Navy", was listed as two products ("Kurta , Navy").

## 1.0.1 - 2026-12-17

### Fixed

- `npm test` failed on Node.js 20 with "Could not find test/*.test.mjs": the glob was quoted, and `node --test` only expands globs itself from Node.js 21. The pattern is now left to the shell, so the tests run on every supported Node.js version.

### Added

- GitHub Actions CI running `npm test` on Node.js 20, 22 and 24, with a CI badge in the README.

## 1.0.0 - 2026-12-16

### Added

- Recipes with guides, definitions and Liquid:
  - Size chart (`size_chart` metaobject, CSV table, fallback chart) - `snippets/mfr-size-chart.liquid`.
  - Product specifications table - `sections/mfr-product-specs.liquid`.
  - Product FAQs with FAQPage structured data - `sections/mfr-product-faqs.liquid`.
  - Ingredients and allergens - `sections/mfr-ingredients.liquid`.
  - Store locations with city filter and Store structured data - `sections/mfr-store-locations.liquid`.
  - Testimonials with rating field and product filter - `sections/mfr-testimonials.liquid`, `snippets/mfr-testimonial-card.liquid`.
  - Related products with Product Recommendations API fallback - `sections/mfr-related-products.liquid`, `snippets/mfr-product-card.liquid`.
  - Delivery estimate and delivery zones - `snippets/mfr-delivery-estimate.liquid`, `snippets/mfr-delivery-zones.liquid`.
  - Cash on delivery note for product and cart - `snippets/mfr-cod-note.liquid`.
- `definitions/*.json` for every recipe, shaped like the Admin GraphQL inputs.
- `npm run graphql` prints `metaobjectDefinitionCreate` / `metafieldDefinitionCreate` mutations for a recipe.
- `npm test`: unit tests plus `scripts/check.mjs`, which validates Liquid tag balance, section schema JSON, definitions, Liquid-to-definition cross references and the code samples and links in the docs.
