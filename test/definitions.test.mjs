import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkDefinitionFile, isKnownType } from '../scripts/lib/definitions.mjs';

const valid = {
  recipe: 'product-faqs',
  metaobjects: [
    {
      type: 'faq',
      name: 'FAQ',
      displayNameKey: 'question',
      access: { storefront: 'PUBLIC_READ' },
      fieldDefinitions: [
        { key: 'question', name: 'Question', type: 'single_line_text_field', required: true },
        { key: 'answer', name: 'Answer', type: 'rich_text_field', required: true },
      ],
    },
  ],
  metafields: [
    {
      ownerType: 'PRODUCT',
      namespace: 'custom',
      key: 'faqs',
      name: 'FAQs',
      type: 'list.metaobject_reference',
      metaobjectType: 'faq',
      validations: [{ name: 'list.max', value: '10' }],
    },
  ],
};

test('known metafield types', () => {
  for (const t of ['single_line_text_field', 'rich_text_field', 'list.product_reference', 'list.metaobject_reference', 'money', 'rating']) {
    assert.ok(isKnownType(t), t);
  }
  for (const t of ['string', 'list.rich_text_field', 'list.boolean', 'list.list.url', undefined]) {
    assert.ok(!isKnownType(t), String(t));
  }
});

test('a valid file passes and reports what it defines', () => {
  const result = checkDefinitionFile(valid, 'product-faqs');
  assert.deepEqual(result.errors, []);
  assert.deepEqual([...result.metafields], ['product.custom.faqs']);
  assert.deepEqual([...result.metaobjects], ['faq']);
  assert.deepEqual([...result.references], ['faq']);
});

test('recipe name must match the file name', () => {
  assert.match(checkDefinitionFile(valid, 'faqs').errors[0], /"recipe" should be "faqs"/);
});

test('common mistakes are caught', () => {
  const broken = structuredClone(valid);
  broken.metaobjects[0].access.storefront = 'NONE';
  broken.metaobjects[0].displayNameKey = 'title';
  broken.metaobjects[0].fieldDefinitions.push({ key: 'answer', name: 'Dup', type: 'text' });
  broken.metafields[0].ownerType = 'PRODUCTS';
  broken.metafields[0].namespace = 'c';
  delete broken.metafields[0].metaobjectType;
  broken.metafields[0].validations = [{ name: 'list.max', value: 10 }];
  const { errors } = checkDefinitionFile(broken, 'product-faqs');
  const joined = errors.join('\n');
  assert.match(joined, /PUBLIC_READ/);
  assert.match(joined, /displayNameKey "title"/);
  assert.match(joined, /duplicate key "answer"/);
  assert.match(joined, /unknown type "text"/);
  assert.match(joined, /ownerType "PRODUCTS"/);
  assert.match(joined, /namespace must be/);
  assert.match(joined, /needs "metaobjectType"/);
  assert.match(joined, /expects strings/);
});

test('choices validation must be a JSON array string', () => {
  const data = {
    recipe: 'x',
    metafields: [{
      ownerType: 'SHOP', namespace: 'custom', key: 'mode', name: 'Mode', type: 'single_line_text_field',
      validations: [{ name: 'choices', value: 'a,b' }],
    }],
  };
  assert.match(checkDefinitionFile(data, 'x').errors[0], /JSON array string/);
  data.metafields[0].validations[0].value = '["a","b"]';
  assert.deepEqual(checkDefinitionFile(data, 'x').errors, []);
});

test('min above max and non-numeric list limits are caught', () => {
  const data = {
    recipe: 'x',
    metafields: [{
      ownerType: 'PRODUCT', namespace: 'custom', key: 'days', name: 'Days', type: 'number_integer',
      validations: [{ name: 'min', value: '60' }, { name: 'max', value: '0' }],
    }, {
      ownerType: 'PRODUCT', namespace: 'custom', key: 'links', name: 'Links', type: 'list.url',
      validations: [{ name: 'list.min', value: '2' }, { name: 'list.max', value: 'ten' }],
    }],
  };
  const joined = checkDefinitionFile(data, 'x').errors.join('\n');
  assert.match(joined, /metafields\[0\]\.validations "min" \(60\) is above "max" \(0\)/);
  assert.match(joined, /metafields\[1\]\.validations\[1\] "list.max" value must be a whole number, found "ten"/);
  data.metafields[0].validations = [{ name: 'min', value: '0' }, { name: 'max', value: '60' }];
  data.metafields[1].validations = [{ name: 'list.min', value: '2' }, { name: 'list.max', value: '10' }];
  assert.deepEqual(checkDefinitionFile(data, 'x').errors, []);
  // Dates are not compared as numbers.
  data.metafields[0].type = 'date';
  data.metafields[0].validations = [{ name: 'min', value: '2026-01-01' }, { name: 'max', value: '2025-01-01' }];
  assert.deepEqual(checkDefinitionFile(data, 'x').errors, []);
});

test('empty files are rejected', () => {
  assert.match(checkDefinitionFile({ recipe: 'x' }, 'x').errors[0], /defines no/);
  assert.match(checkDefinitionFile([], 'x').errors[0], /JSON object/);
});
