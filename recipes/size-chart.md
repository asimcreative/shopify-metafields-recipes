# Shopify size chart with a metaobject

Type a size chart once, link it to every product that uses it, and show it as an accessible table in a popup on the product page. No app and no image of a table: the chart is real HTML, so it is readable on mobile, by screen readers and by search engines.

Files: [`snippets/mfr-size-chart.liquid`](../snippets/mfr-size-chart.liquid), [`definitions/size-chart.json`](../definitions/size-chart.json)

## What you get

- A **Size chart** metaobject (title, CSV table, unit note, measuring tips, guide image).
- A **product metafield** `custom.size_chart` that points at one chart.
- An optional **fallback chart** for products that have none.
- A button that opens a native `<dialog>` with a scrollable table.

## 1. Create the metaobject definition

Shopify admin: **Settings > Custom data > Metaobjects > Add definition**.

- Name: `Size chart` (type `size_chart`)
- Options: turn on **Storefronts** access (the Liquid cannot read it otherwise)

| Field name | Key | Type | Notes |
| --- | --- | --- | --- |
| Title | `title` | Single line text | Required. Used as display name. |
| Table (CSV) | `table` | Multi-line text | Required. One row per line, cells separated by commas. |
| Unit note | `unit_note` | Single line text | e.g. "All measurements are in inches." |
| How to measure | `how_to_measure` | Rich text | Optional tips. |
| Guide image | `image` | File (images only) | Optional diagram. |

## 2. Create the product metafield definition

**Settings > Custom data > Products > Add definition**

| Name | Namespace and key | Type |
| --- | --- | --- |
| Size chart | `custom.size_chart` | Metaobject, reference to **Size chart** (one entry) |

## 3. Add chart entries

**Content > Metaobjects > Size chart > Add entry**. Example for a men's kurta:

```text
Size, Chest, Length, Shoulder, Sleeve
S, 38, 40, 17, 23
M, 40, 41, 17.5, 23.5
L, 42, 42, 18, 24
XL, 44, 43, 18.5, 24.5
```

Tip: in Google Sheets or Excel, **File > Download > CSV**, open the file in a text editor and paste it. Keep commas out of the cells themselves.

Then open a product and pick the chart in the **Size chart** metafield at the bottom of the page. Bulk edit (**Products > select > Bulk edit > Columns > Size chart**) is the quickest way to link many products.

## 4. Add the snippet to your theme

Copy `snippets/mfr-size-chart.liquid` into your theme's `snippets` folder, then render it on the product page. In Dawn, add a **Custom Liquid** block to the product information section (or edit `sections/main-product.liquid` next to the variant picker):

```liquid
{% render 'mfr-size-chart', product: product %}
```

With a store-wide fallback chart whose entry handle is `kurta-sizes`:

```liquid
{% render 'mfr-size-chart', product: product, fallback_handle: 'kurta-sizes', button_label: 'Size guide' %}
```

## How it works

```liquid
{%- assign chart = product.metafields.custom.size_chart.value -%}
{%- if chart == blank and fallback_handle != blank -%}
  {%- assign chart = shop.metaobjects.size_chart[fallback_handle] -%}
{%- endif -%}
{%- assign rows = chart.table.value | strip | newline_to_br | strip_newlines | split: '<br />' -%}
{%- for row in rows -%}
  {%- assign cells = row | split: ',' -%}
  {{ cells.first | strip | escape }}
{%- endfor -%}
```

- `.value` on a metaobject reference metafield returns the metaobject; each field is read with `chart.field_key.value`.
- `newline_to_br | strip_newlines | split: '<br />'` is a reliable way to split a multi-line text field into lines, whatever line endings the admin saved.
- Every cell is passed through `escape`, so a stray `<` in the admin cannot break the page.
- Rich text fields are rendered with `| metafield_tag`, which outputs Shopify's own HTML for headings, lists and links.

## FAQ

**Nothing shows up.** Check that the metaobject definition has Storefronts access, the entry is **Active** (not Draft), and the product has a chart selected or you passed a `fallback_handle`.

**Can I use a different chart per collection?** Yes: create one entry per collection and bulk edit the products of each collection, or add a collection metafield and read `collection.metafields.custom.size_chart.value` on collection-aware templates.

**Can I show centimetres and inches?** Add both as columns (`Chest (in), Chest (cm)`) or create two entries and link the one your market uses.

**Can the chart be translated?** Yes. Metaobject entries can be translated with the Translate & Adapt app; the snippet outputs whatever the current language provides.
