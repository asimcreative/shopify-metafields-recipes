# Shopify testimonials section with metaobjects

Customer testimonials managed as content: each quote is a metaobject entry with name, city, star rating, photo and the product bought. Show them on the home page, or on each product page filtered to that product.

Files: [`sections/mfr-testimonials.liquid`](../sections/mfr-testimonials.liquid), [`snippets/mfr-testimonial-card.liquid`](../snippets/mfr-testimonial-card.liquid), [`definitions/testimonials.json`](../definitions/testimonials.json)

## What you get

- A **Testimonial** metaobject with a real `rating` field (1 to 5), so ratings are validated in the admin.
- One section for every page: pick entries by hand, or show all of them.
- **Only this product's testimonials** on product pages, using the entry's Product field.
- Accessible stars: SVG icons hidden from screen readers and a text label "Rated 4 out of 5".
- A grid on desktop and a swipeable row on phones with CSS scroll snap, no slider library.

## 1. Create the metaobject definition

**Settings > Custom data > Metaobjects > Add definition**: name `Testimonial`, type `testimonial`, **Storefronts** access on.

| Field name | Key | Type | Notes |
| --- | --- | --- | --- |
| Customer name | `author` | Single line text | Required, display name |
| City | `city` | Single line text | e.g. Lahore |
| Quote | `quote` | Multi-line text | Required, max 600 characters |
| Rating | `rating` | Rating | Min 1, max 5 |
| Photo | `photo` | File, images only | Optional |
| Product | `product` | Product | Optional |
| Verified buyer | `verified` | True or false | Optional |

## 2. Add entries

**Content > Metaobjects > Testimonial > Add entry**. Use real quotes from real customers, with their permission. Consumer protection rules, such as the US FTC's [rule on reviews and testimonials](https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers), forbid invented testimonials.

## 3. Add the section

Copy both files into your theme (`sections/` and `snippets/`). In the theme editor, **Add section > Testimonials**:

- **Home page**: leave **Testimonials** empty to show the latest entries, or pick your best ones.
- **Product template**: turn on **Only this product's testimonials**. Products without linked quotes show nothing.

To show one quote anywhere, render the card with an entry handle:

```liquid
<ul role="list">
  {% render 'mfr-testimonial-card', testimonial: shop.metaobjects.testimonial['ayesha-karachi'] %}
</ul>
```

## How it works

```liquid
{%- for t in shop.metaobjects.testimonial.values -%}
  {%- if t.product.value.id != product.id -%}{%- continue -%}{%- endif -%}
  {%- assign stars = t.rating.value.rating | round -%}
  {%- assign scale = t.rating.value.scale_max | round -%}
  {{ t.quote.value | escape }} ({{ stars }} / {{ scale }})
{%- endfor -%}
```

- A rating field's `.value` has `rating`, `scale_min` and `scale_max`, so the stars follow the scale set in the definition.
- A product reference field's `.value` is a full product object: `url`, `title`, `featured_image` and so on.
- Cards are collected in a `capture`; if the filter leaves nothing, the section prints nothing on the storefront.

## FAQ

**Should I add Review structured data?** No. Google does not accept self-serving reviews (reviews a business collects and shows about itself) for rich results. Use a reviews app with verified purchase data if you need review stars in search.

**How do I order the testimonials?** Pick entries in the **Testimonials** setting; they are shown in that order. Without a pick, Liquid returns entries in the admin's default order.

**Can I translate quotes into Urdu?** Yes, with Translate & Adapt. Customer names usually stay as they are.
