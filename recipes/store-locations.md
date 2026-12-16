# Shopify store locator with metaobjects

A store locations page for Shopify without an app: every branch is a metaobject entry with address, opening hours, phone, WhatsApp, map link and photo. Customers filter by city and get one-tap **Directions**, **Call** and **WhatsApp** buttons.

Files: [`sections/mfr-store-locations.liquid`](../sections/mfr-store-locations.liquid), [`definitions/store-locations.json`](../definitions/store-locations.json)

## What you get

- A **Store location** metaobject. Adding a branch is a content edit, not a theme edit.
- City filter buttons built from the entries (Karachi, Lahore, Islamabad...), with a screen reader status message.
- Directions link from your Google Maps share link, or built from the address when you leave it empty.
- `tel:` and `wa.me` click-to-chat links.
- Optional `Store` structured data (JSON-LD) for every location.

## 1. Create the metaobject definition

**Settings > Custom data > Metaobjects > Add definition**: name `Store location`, type `store_location`, **Storefronts** access on.

| Field name | Key | Type | Notes |
| --- | --- | --- | --- |
| Name | `name` | Single line text | Required, display name |
| City | `city` | Single line text | Required, used by the filter |
| Address | `address` | Multi-line text | Required |
| Phone | `phone` | Single line text | As customers dial it |
| WhatsApp number | `whatsapp` | Single line text | Digits only, international format, regex `^[0-9]{10,15}$` |
| Opening hours | `opening_hours` | Multi-line text | One line per day range |
| Map link | `map_url` | URL | Optional |
| Photo | `image` | File, images only | Optional |
| Offers store pickup | `pickup` | True or false | Optional |

No product metafield is needed.

## 2. Add your branches

**Content > Metaobjects > Store location > Add entry**. Example:

| Field | Value |
| --- | --- |
| Name | Clifton Outlet |
| City | Karachi |
| Address | Shop 12, Example Mall, Block 5, Clifton |
| Phone | 021 0000000 |
| WhatsApp number | 923000000000 |
| Opening hours | Mon-Sat: 11am - 10pm, Sun: 2pm - 10pm |

## 3. Create the page

1. Copy `sections/mfr-store-locations.liquid` into your theme's `sections` folder.
2. **Online Store > Pages > Add page** "Our stores".
3. In the theme editor create a page template (for example `page.stores`), **Add section > Store locations**, and assign the template to the page.

Leave **Locations** empty to show every entry, or pick entries to control the order.

## How it works

```liquid
{%- assign locations = section.settings.locations -%}
{%- if locations == blank -%}
  {%- assign locations = shop.metaobjects.store_location.values -%}
{%- endif -%}

{%- assign cities = '' -%}
{%- for loc in locations -%}
  {%- assign cities = cities | append: loc.city.value | append: '|' -%}
{%- endfor -%}
{%- assign cities = cities | split: '|' | uniq -%}
```

- `shop.metaobjects.store_location.values` returns every active entry of the type. A `metaobject_list` setting returns the hand-picked entries instead.
- Liquid has no "group by" for metaobjects, so the city list is built as a string and turned into a unique array with `split` and `uniq`.
- Each card has `data-city="{{ loc.city.value | handleize }}"`. A tiny custom element toggles the `hidden` attribute, so all locations are in the HTML for search engines and no-JS visitors.
- Without a map link, the directions button uses `https://www.google.com/maps/search/?api=1&query=` plus the name and address, `url_encode`d.

## FAQ

**Can I show an embedded map?** You can add a Google Maps embed per location, but each iframe is heavy. A "Directions" link keeps the page fast; open the map only when someone asks for it.

**Do locations need to match Shopify's POS locations?** No. These entries are content only. Shopify's own locations (Settings > Locations) are for inventory and are not readable as a list in Liquid.

**Can I show the nearest store?** Not in Liquid, because it has no visitor location. Group by city as this section does, or add a small script using the browser's geolocation if you store coordinates.
