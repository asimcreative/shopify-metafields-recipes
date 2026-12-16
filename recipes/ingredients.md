# Shopify ingredients and allergens section with metaobjects

Show key ingredients as photo cards, the full ingredient list, allergen badges and usage instructions on the product page. Made for skincare, herbal, food and beauty stores where the same ingredient appears in many products.

Files: [`sections/mfr-ingredients.liquid`](../sections/mfr-ingredients.liquid), [`definitions/ingredients.json`](../definitions/ingredients.json)

## What you get

- An **Ingredient** metaobject: name, photo, benefit and origin. Describe "Aloe vera" once, link it everywhere.
- **Key ingredients** cards (up to 8 per product) in a responsive grid.
- **Allergen** badges from a list field with fixed choices, so staff cannot misspell "Peanuts".
- The **full ingredient list** (as printed on the pack) and **How to use** in collapsible panels.

## 1. Create the metaobject definition

**Settings > Custom data > Metaobjects > Add definition**: name `Ingredient`, type `ingredient`, **Storefronts** access on.

| Field name | Key | Type |
| --- | --- | --- |
| Name | `name` | Single line text (required, display name) |
| Image | `image` | File, images only |
| Benefit | `benefit` | Multi-line text |
| Origin | `origin` | Single line text |

## 2. Create the product metafield definitions

**Settings > Custom data > Products > Add definition**

| Name | Namespace and key | Type |
| --- | --- | --- |
| Key ingredients | `custom.key_ingredients` | Metaobject reference to **Ingredient**, list, max 8 |
| Full ingredient list | `custom.full_ingredients` | Multi-line text |
| Allergens | `custom.allergens` | Single line text, list, **Limit to preset choices** |
| How to use | `custom.how_to_use` | Rich text |

Preset choices for **Allergens** (edit to suit your products): Milk, Eggs, Peanuts, Tree nuts, Gluten, Soy, Sesame, Fish, Shellfish, Mustard.

## 3. Example content

| Ingredient | Benefit | Origin |
| --- | --- | --- |
| Aloe vera | Soothes and hydrates sun-stressed skin. | Organic gel, Sindh |
| Sea buckthorn oil | Rich in omega-7 for a healthy glow. | Cold-pressed, Gilgit-Baltistan |
| Pink salt | Gentle exfoliation without stripping moisture. | Khewra salt range |

## 4. Add the section

Copy `sections/mfr-ingredients.liquid` into your theme's `sections` folder. In the theme editor, open **Products > Default product > Add section > Ingredients**.

## How it works

```liquid
{%- for item in product.metafields.custom.key_ingredients.value -%}
  {{ item.image.value | image_url: width: 480 | image_tag: loading: 'lazy', widths: '160, 240, 320, 480', alt: item.name.value }}
  <h3>{{ item.name.value | escape }}</h3>
{%- endfor -%}

{%- for allergen in product.metafields.custom.allergens.value -%}
  <span>{{ allergen | escape }}</span>
{%- endfor -%}
```

- A file reference's `.value` is a media image, so the normal `image_url` and `image_tag` filters give responsive `srcset` images with lazy loading.
- A `list.single_line_text_field` value is an array of strings, ready to loop over.
- Each part checks for `blank` first, and the whole section is skipped when the product has none of the fields filled in.

## FAQ

**Can I show ingredients in the product card on collection pages?** Yes: in your card snippet, loop over `card_product.metafields.custom.key_ingredients.value` and print names only (skip images there to keep collection pages fast).

**Is the full list searchable?** The storefront search does not index metafields by default. In the Search & Discovery app you can add product metafields as search fields.

**Do I need allergen badges for a cosmetics store?** Use the same field for things like "Fragrance" or "Essential oils" by changing the preset choices.
