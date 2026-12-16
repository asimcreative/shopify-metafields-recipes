# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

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
