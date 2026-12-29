# Shopify product FAQs with metaobjects

Per-product FAQ accordions built from metaobjects. Write each question once, attach it to any number of products, and fall back to store-wide questions on products that have none. Optional FAQPage structured data is included.

Files: [`sections/mfr-product-faqs.liquid`](../sections/mfr-product-faqs.liquid), [`definitions/product-faqs.json`](../definitions/product-faqs.json)

## What you get

- An **FAQ** metaobject (question + rich text answer).
- A product metafield `custom.faqs`: a list of FAQ entries, shown in the order you pick them.
- Store-wide FAQs picked in the theme editor with a `metaobject_list` setting, used as a fallback or appended.
- An accessible accordion with `<details>` and `<summary>`: no JavaScript, works with the keyboard.
- FAQPage JSON-LD built from the same entries, so the markup and the visible text never drift apart.

## 1. Create the metaobject definition

**Settings > Custom data > Metaobjects > Add definition**: name `FAQ`, type `faq`, **Storefronts** access on.

| Field name | Key | Type | Notes |
| --- | --- | --- | --- |
| Question | `question` | Single line text | Required, max 200 characters. Display name. |
| Answer | `answer` | Rich text | Required. Lists and links are allowed. |

## 2. Create the product metafield definition

**Settings > Custom data > Products > Add definition**

| Name | Namespace and key | Type |
| --- | --- | --- |
| FAQs | `custom.faqs` | Metaobject, reference to **FAQ**, **List of entries** |

## 3. Write FAQs that work for a COD store

Good candidates for shared entries (create once in **Content > Metaobjects > FAQ**):

- Is cash on delivery available?
- How long does delivery take to Karachi, Lahore and Islamabad?
- Can I open the parcel before paying?
- How do exchanges work if the size does not fit?

Product-specific entries ("Is this lawn fabric pre-washed?") sit next to them in the same list.

## 4. Add the section

Copy `sections/mfr-product-faqs.liquid` into your theme's `sections` folder. In the theme editor, open the product template, **Add section > Product FAQs**. Pick store-wide FAQs in **Store-wide FAQs** if you want a fallback.

The section also works on a normal page template: there is no `product`, so it shows only the store-wide FAQs. That makes a quick FAQ page.

## How it works

```liquid
{%- assign faqs = product.metafields.custom.faqs.value -%}
{%- for faq in faqs -%}
  <details>
    <summary>{{ faq.question.value | escape }}</summary>
    {{ faq.answer | metafield_tag }}
  </details>
{%- endfor -%}
```

- `.value` on a list of metaobject references returns the entries in the order chosen in the admin.
- The rich text answer is rendered with `metafield_tag`. For JSON-LD the same field goes through `metafield_tag | strip_html | strip | json`, which produces a safe JSON string without stray spaces or line breaks at the ends.
- Store-wide FAQs come from a `metaobject_list` setting, which returns the same kind of entries, so both lists share the same markup.

## FAQ

**Will Google show FAQ rich results?** Since 2023 Google shows FAQ rich results mostly for well-known government and health sites. The structured data is still valid and harmless, and other search engines read it. Turn it off in the section if another app already outputs FAQPage data, because a page should have only one.

**Can I translate the questions?** Yes, metaobject entries are translatable with the Translate & Adapt app, including Urdu.

**How many FAQs can a product have?** As many as the list holds; the section shows up to the **Maximum questions** setting (default 10).
