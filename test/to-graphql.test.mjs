import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { placeholder, toGraphql, toGraphqlValue } from '../scripts/to-graphql.mjs';

test('values become GraphQL literals with bare enums', () => {
  assert.equal(
    toGraphqlValue({ ownerType: 'PRODUCT', name: 'A "b"', list: [1, true] }, new Set(['ownerType'])),
    '{ ownerType: PRODUCT, name: "A \\"b\\"", list: [1, true] }',
  );
});

test('placeholders are upper-case and safe', () => {
  assert.equal(placeholder('size_chart'), '<SIZE_CHART_DEFINITION_ID>');
  assert.equal(placeholder('store-location'), '<STORE_LOCATION_DEFINITION_ID>');
});

test('a recipe turns into lookups and create mutations', async () => {
  const data = JSON.parse(await readFile(new URL('../definitions/size-chart.json', import.meta.url), 'utf8'));
  const out = toGraphql(data);
  assert.match(out, /metaobjectDefinitionByType\(type: "size_chart"\)/);
  assert.match(out, /metaobjectDefinitionCreate\(definition: \{ type: "size_chart"/);
  assert.match(out, /access: \{ storefront: PUBLIC_READ \}/);
  assert.match(out, /metafieldDefinitionCreate\(definition: \{ name: "Size chart", namespace: "custom", key: "size_chart", type: "metaobject_reference", ownerType: PRODUCT/);
  assert.match(out, /name: "metaobject_definition_id", value: "<SIZE_CHART_DEFINITION_ID>"/);
  // Order: create the metaobject, look up its id, then create the metafield.
  assert.ok(out.indexOf('metaobjectDefinitionCreate') < out.indexOf('metaobjectDefinitionByType'));
  assert.ok(out.indexOf('metaobjectDefinitionByType') < out.indexOf('metafieldDefinitionCreate'));
});

test('metafield-only recipes need no lookup', async () => {
  const data = JSON.parse(await readFile(new URL('../definitions/cod-notes.json', import.meta.url), 'utf8'));
  const out = toGraphql(data);
  assert.doesNotMatch(out, /metaobjectDefinitionByType/);
  assert.equal(out.match(/metafieldDefinitionCreate/g).length, 5);
  assert.match(out, /ownerType: SHOP/);
});
