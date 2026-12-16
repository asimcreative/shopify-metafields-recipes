# Shopify product specifications table from metafields

A specifications table on the product page, filled from product and variant metafields. Merchants type the specs in the product admin, and the theme shows a clean, mobile-friendly two-column table. Empty rows are hidden, so one section works for every product.

Files: [`sections/mfr-product-specs.liquid`](../sections/mfr-product-specs.liquid), [`definitions/product-specs.json`](../definitions/product-specs.json)

## What you get

- Fixed rows for **Material**, **Care**, **Warranty** and per-variant **Dimensions**.
- A free-form **Specifications** field where each line is `Label: Value`, for anything else.
- **Spec row** blocks that can be connected to any other metafield in the theme editor.
- Optional brand, product type, SKU and shipping weight rows.
- Table or collapsible panel. On phones, rows stack so long values never overflow.

## 1. Create the metafield definitions

**Settings > Custom data > Products > Add definition**

| Name | Namespace and key | Type |
| --- | --- | --- |
| Specifications | `custom.specs` | Multi-line text |
| Material | `custom.material` | Single line text |
| Care instructions | `custom.care_instructions` | Multi-line text |
| Warranty | `custom.warranty` | Single line text |

**Settings > Custom data > Variants > Add definition**

| Name | Namespace and key | Type |
| --- | --- | --- |
| Dimensions | `custom.dimensions` | Single line text |

## 2. Fill in a product

Example **Specifications** value for a lawn suit:

```text
Fabric: Lawn, 100% cotton
Pieces: 3 (shirt, dupatta, trouser)
Shirt length: 2.5 metres
Dupatta: Chiffon, 2.5 metres
Work: Digital print with embroidered neckline
```

Only the first colon splits the label from the value, so `Delivery time: 10:30 to 6:00` keeps its times.

## 3. Add the section

Copy `sections/mfr-product-specs.liquid` into your theme's `sections` folder. In the theme editor open **Products > Default product**, click **Add section** and choose **Product specs**. It is limited to product templates with `enabled_on`.

To show a metafield that is not covered, add a **Spec row** block, type the label, then click the **Insert dynamic source** icon next to **Value** and pick the metafield.

## How it works

```liquid
{%- assign lines = product.metafields.custom.specs.value | strip | newline_to_br | strip_newlines | split: '<br />' -%}
{%- for line in lines -%}
  {%- assign label = line | split: ':' | first | strip -%}
  {%- assign value = line | remove_first: label | strip | remove_first: ':' | strip -%}
  {%- if label != blank and value != blank -%}
    <tr><th scope="row">{{ label | escape }}</th><td>{{ value | escape }}</td></tr>
  {%- endif -%}
{%- endfor -%}
```

- All rows are collected in a `capture`. If nothing was captured, the section prints nothing on the storefront and a hint in the theme editor (`request.design_mode`).
- Weight uses the `weight_with_unit` filter with the variant's own `weight_unit`.
- Every value typed by a merchant goes through `escape`; block values come from an `inline_richtext` setting, which Shopify already sanitises.

## FAQ

**The SKU or dimensions do not change when I pick another variant.** The table shows the variant in the URL (`?variant=`) when the page loads. Dawn re-renders only its main product section on variant change. If you need live updates, move the table into the main product section as a Custom Liquid block, or reload the section with the Section Rendering API.

**Can I use a JSON metafield instead of `Label: Value` text?** You can, but the multi-line text field is easier for staff to edit and needs no validation. If you already have a JSON metafield, loop over it with `{% for pair in product.metafields.custom.spec_json.value %}{{ pair[0] }}: {{ pair[1] }}{% endfor %}`.

**Does it help SEO?** The table is plain HTML in the page, so search engines can read it. For product structured data, keep using your theme's `Product` JSON-LD.
