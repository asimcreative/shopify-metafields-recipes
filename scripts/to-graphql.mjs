#!/usr/bin/env node
// Prints Admin GraphQL mutations that create the definitions of a recipe,
// so you can paste them into the Shopify GraphiQL app or your own script
// instead of clicking through Settings > Custom data.
//
//   node scripts/to-graphql.mjs size-chart
//   node scripts/to-graphql.mjs --all
//
// Metaobject definitions are created first. A metafield that references a
// metaobject needs that definition's ID, which differs per store, so the
// output uses a placeholder such as <SIZE_CHART_DEFINITION_ID> and a query
// that returns the real ID. Run the documents one by one, in order.

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Serialises a JS value as a GraphQL input literal (enums stay bare). */
export function toGraphqlValue(value, enumKeys = new Set(), key = '') {
  if (Array.isArray(value)) return `[${value.map((v) => toGraphqlValue(v, enumKeys, key)).join(', ')}]`;
  if (value && typeof value === 'object') {
    const parts = Object.entries(value).map(([k, v]) => `${k}: ${toGraphqlValue(v, enumKeys, k)}`);
    return `{ ${parts.join(', ')} }`;
  }
  if (typeof value === 'string') return enumKeys.has(key) ? value : JSON.stringify(value);
  return String(value);
}

export function placeholder(type) {
  return `<${type.toUpperCase().replace(/[^A-Z0-9]/g, '_')}_DEFINITION_ID>`;
}

function referenceValidations(def) {
  const validations = [...(def.validations ?? [])];
  if (def.metaobjectType) {
    validations.push({ name: 'metaobject_definition_id', value: placeholder(def.metaobjectType) });
  }
  return validations;
}

/** Builds the GraphQL documents for one definitions file. */
export function toGraphql(data) {
  const metaobjectDocs = [];
  const metafieldDocs = [];
  const enums = new Set(['storefront', 'ownerType']);
  const referenced = new Set();

  for (const mo of data.metaobjects ?? []) {
    const definition = {
      type: mo.type,
      name: mo.name,
      ...(mo.description ? { description: mo.description } : {}),
      ...(mo.displayNameKey ? { displayNameKey: mo.displayNameKey } : {}),
      access: mo.access,
      fieldDefinitions: mo.fieldDefinitions.map((field) => {
        if (field.metaobjectType) referenced.add(field.metaobjectType);
        const out = { key: field.key, name: field.name, type: field.type };
        if (field.description) out.description = field.description;
        if (field.required) out.required = true;
        const validations = referenceValidations(field);
        if (validations.length) out.validations = validations;
        return out;
      }),
    };
    metaobjectDocs.push(
      `# Metaobject definition: ${mo.name}\n` +
        `mutation {\n  metaobjectDefinitionCreate(definition: ${toGraphqlValue(definition, enums)}) {\n` +
        '    metaobjectDefinition { id type }\n    userErrors { field message }\n  }\n}',
    );
  }

  for (const mf of data.metafields ?? []) {
    if (mf.metaobjectType) referenced.add(mf.metaobjectType);
    const definition = {
      name: mf.name,
      namespace: mf.namespace,
      key: mf.key,
      type: mf.type,
      ownerType: mf.ownerType,
      ...(mf.description ? { description: mf.description } : {}),
    };
    const validations = referenceValidations(mf);
    if (validations.length) definition.validations = validations;
    metafieldDocs.push(
      `# Metafield definition: ${mf.ownerType.toLowerCase()}.${mf.namespace}.${mf.key}\n` +
        `mutation {\n  metafieldDefinitionCreate(definition: ${toGraphqlValue(definition, enums)}) {\n` +
        '    createdDefinition { id }\n    userErrors { field message }\n  }\n}',
    );
  }

  const lookups = [...referenced].map(
    (type) =>
      `# Replace ${placeholder(type)} with the id returned here\n` +
      `query {\n  metaobjectDefinitionByType(type: ${JSON.stringify(type)}) { id }\n}`,
  );
  // Create metaobject definitions first (their response already holds the
  // id), then look up ids for references, then create the metafields.
  return [...metaobjectDocs, ...lookups, ...metafieldDocs].join('\n\n') + '\n';
}

async function main() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const arg = process.argv[2];
  const all = (await readdir(join(root, 'definitions'))).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
  if (!arg || (arg !== '--all' && !all.includes(arg))) {
    console.error(`Usage: node scripts/to-graphql.mjs <recipe|--all>\nRecipes: ${all.join(', ')}`);
    process.exit(1);
  }
  for (const recipe of arg === '--all' ? all : [arg]) {
    const data = JSON.parse(await readFile(join(root, 'definitions', `${recipe}.json`), 'utf8'));
    console.log(`# ===== ${recipe} =====\n`);
    console.log(toGraphql(data));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
