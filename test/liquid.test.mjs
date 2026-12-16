import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkTags,
  checkOutputs,
  checkHeader,
  checkSchema,
  metafieldReferences,
  metaobjectReferences,
} from '../scripts/lib/liquid.mjs';

test('balanced block tags pass', () => {
  const src = `{% if a %}{% for x in list %}{{ x }}{% else %}none{% endfor %}{% elsif b %}{% endif %}`;
  assert.deepEqual(checkTags(src), []);
});

test('tags inside {% liquid %} are counted', () => {
  const src = `{%- liquid
  if product
    for x in product.tags
      echo x
    endfor
  endif
-%}`;
  assert.deepEqual(checkTags(src), []);
  assert.match(checkTags(src.replace('    endfor\n', ''))[0], /endif %\} does not match \{% for %\}/);
});

test('mismatched end tag is reported with line numbers', () => {
  const errors = checkTags('{% if a %}\n{% for x in y %}\n{% endif %}');
  assert.equal(errors.length, 1);
  assert.match(errors[0], /line 3: \{% endif %\} does not match \{% for %\} opened on line 2/);
});

test('unclosed tags are reported', () => {
  assert.match(checkTags('{% unless a %}x')[0], /\{% unless %\} is never closed/);
  assert.match(checkTags('{% comment %}x')[0], /\{% comment %\} is never closed/);
});

test('content of comment, raw and schema is ignored', () => {
  assert.deepEqual(checkTags('{% comment %}{% if %}{% endcomment %}{% raw %}{% for %}{% endraw %}'), []);
});

test('{% include %} is rejected', () => {
  assert.match(checkTags("{% include 'x' %}")[0], /deprecated/);
});

test('else and when outside a block are rejected', () => {
  assert.match(checkTags('{% else %}')[0], /outside/);
  assert.match(checkTags('{% if a %}{% when 1 %}{% endif %}')[0], /outside/);
  assert.deepEqual(checkTags("{% case a %}{% when 'x', 'y' %}1{% else %}2{% endcase %}"), []);
});

test('output tags must be closed and not nested', () => {
  assert.deepEqual(checkOutputs('{{ a }} {{- b | default: "x" -}}'), []);
  assert.match(checkOutputs('{{ a ')[0], /never closed/);
  assert.match(checkOutputs('{{ a {{ b }}')[0], /inside another/);
  assert.deepEqual(checkOutputs('{% raw %}{{ {% endraw %}'), []);
});

test('header must document usage and metafields', () => {
  const ok = `{% comment %}
  Snippet: x
  Metafields: product.custom.x
  Usage:
    {% render 'x', product: product %}
{% endcomment %}`;
  assert.deepEqual(checkHeader(ok), []);
  assert.match(checkHeader('<div></div>')[0], /missing usage header/);
  assert.match(checkHeader(ok.replace('Metafields:', 'Reads:'))[0], /metafields or metaobjects/);
  assert.match(checkHeader(ok.replace("{% render 'x', product: product %}", 'nothing'))[0], /not followed/);
});

const section = (json) => `{% schema %}${json}{% endschema %}`;

test('section schema must parse and follow basic rules', () => {
  const good = section(JSON.stringify({
    name: 'FAQ',
    settings: [
      { type: 'header', content: 'Layout' },
      { type: 'range', id: 'cols', label: 'Columns', min: 1, max: 4, step: 1, default: 2 },
      { type: 'select', id: 'style', label: 'Style', options: [{ value: 'a', label: 'A' }], default: 'a' },
      { type: 'metaobject_list', id: 'faqs', label: 'FAQs', metaobject_type: 'faq' },
    ],
    blocks: [{ type: 'item', name: 'Item', settings: [{ type: 'text', id: 'label', label: 'Label' }] }],
    presets: [{ name: 'FAQ', blocks: [{ type: 'item' }] }],
  }));
  const { errors, summary } = checkSchema(good, true);
  assert.deepEqual(errors, []);
  assert.deepEqual(summary, { settings: 4, blocks: 1, presets: 1 });

  assert.match(checkSchema(section('{ "name": "x", }'), true).errors[0], /not valid JSON/);
  assert.match(checkSchema('', true).errors[0], /exactly one/);
  assert.match(checkSchema(section('{}'), false).errors[0], /snippets must not/);

  const bad = checkSchema(section(JSON.stringify({
    name: 'A very long section name over 25',
    settings: [
      { type: 'range', id: 'r', label: 'R', min: 0, max: 10, step: 3, default: 5 },
      { type: 'text', id: 'r', label: 'Dup' },
      { type: 'metaobject', id: 'm', label: 'M' },
    ],
    presets: [{ name: 'P', blocks: [{ type: 'missing' }] }],
  })), true).errors;
  assert.equal(bad.length, 5);
});

test('metafield and metaobject references are collected', () => {
  const src = `{{ product.metafields.custom.size_chart.value }}
{{ shop.metafields.custom.cod_fee | money }}
{{ product.selected_or_first_available_variant.metafields.custom.weight }}
{{ my_variant.metafields.custom.colour }}
{% for t in shop.metaobjects.testimonial.values %}{% endfor %}
{% schema %}{"settings":[{"type":"metaobject","metaobject_type":"store_location"}]}{% endschema %}`;
  assert.deepEqual([...metafieldReferences(src)].sort(), [
    'product.custom.size_chart',
    'shop.custom.cod_fee',
    'variant.custom.colour',
    'variant.custom.weight',
  ]);
  assert.deepEqual([...metaobjectReferences(src)].sort(), ['store_location', 'testimonial']);
});
