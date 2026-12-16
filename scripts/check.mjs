#!/usr/bin/env node
// Checks every recipe in this repository. No dependencies:
//   npm run check   (or: node scripts/check.mjs)
//
// 1. Liquid files in sections/ and snippets/: usage header, balanced block
//    tags (including inside {% liquid %}), closed output tags, no
//    {% include %}, and a {% schema %} that parses as JSON for sections.
// 2. definitions/*.json: every file parses and uses real Shopify metafield
//    types, owners, keys and storefront access.
// 3. Cross-checks: every metafield and metaobject the Liquid reads is
//    defined, every definition is used, and metaobject references resolve.
// 4. Markdown docs: ```liquid and ```json code blocks are valid and relative
//    links point at files that exist.

import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkHeader,
  checkOutputs,
  checkSchema,
  checkTags,
  metafieldReferences,
  metaobjectReferences,
} from './lib/liquid.mjs';
import { checkDefinitionFile } from './lib/definitions.mjs';
import { checkMarkdown } from './lib/markdown.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const rel = (file) => relative(root, file).replaceAll('\\', '/');

async function list(folder, extension) {
  try {
    const entries = await readdir(join(root, folder));
    return entries.filter((name) => name.endsWith(extension)).sort().map((name) => join(root, folder, name));
  } catch {
    return [];
  }
}

const read = async (file) => (await readFile(file, 'utf8')).replace(/\r\n/g, '\n');

let failed = 0;
let total = 0;
function report(name, errors, detail) {
  total += 1;
  if (errors.length) {
    failed += 1;
    console.log(`FAIL  ${name}`);
    for (const error of errors) console.log(`      - ${error}`);
  } else {
    console.log(`PASS  ${name}${detail ? `  ${detail}` : ''}`);
  }
}

// 1. Liquid
const liquidFiles = [...(await list('sections', '.liquid')), ...(await list('snippets', '.liquid'))];
const usedMetafields = new Map(); // id -> first file
const usedMetaobjects = new Map();
for (const file of liquidFiles) {
  const name = rel(file);
  const source = await read(file);
  const isSection = name.startsWith('sections/');
  const errors = [...checkHeader(source), ...checkTags(source), ...checkOutputs(source)];
  const { errors: schemaErrors, summary } = checkSchema(source, isSection);
  errors.push(...schemaErrors);
  for (const id of metafieldReferences(source)) if (!usedMetafields.has(id)) usedMetafields.set(id, name);
  for (const type of metaobjectReferences(source)) if (!usedMetaobjects.has(type)) usedMetaobjects.set(type, name);
  const detail = summary
    ? `tags balanced, schema JSON ok (${summary.settings} settings, ${summary.blocks} block types, ${summary.presets} presets)`
    : 'tags balanced';
  report(name, errors, detail);
}

// 2. Definitions
const definedMetafields = new Map();
const definedMetaobjects = new Map();
const referencedMetaobjects = new Map();
for (const file of await list('definitions', '.json')) {
  const name = rel(file);
  let data;
  try {
    data = JSON.parse(await read(file));
  } catch (error) {
    report(name, [`not valid JSON: ${error.message}`]);
    continue;
  }
  const recipe = name.replace(/^definitions\//, '').replace(/\.json$/, '');
  const result = checkDefinitionFile(data, recipe);
  for (const id of result.metafields) {
    if (definedMetafields.has(id)) result.errors.push(`${id} is already defined in ${definedMetafields.get(id)}`);
    else definedMetafields.set(id, name);
  }
  for (const type of result.metaobjects) {
    if (definedMetaobjects.has(type)) result.errors.push(`metaobject "${type}" is already defined in ${definedMetaobjects.get(type)}`);
    else definedMetaobjects.set(type, name);
  }
  for (const type of result.references) if (!referencedMetaobjects.has(type)) referencedMetaobjects.set(type, name);
  report(name, result.errors, `${result.metafields.size} metafields, ${result.metaobjects.size} metaobjects`);
}

// 3. Cross-checks
const crossErrors = [];
for (const [id, file] of usedMetafields) {
  if (!definedMetafields.has(id)) crossErrors.push(`${file} reads ${id}, which no definitions file defines`);
}
for (const [type, file] of usedMetaobjects) {
  if (!definedMetaobjects.has(type)) crossErrors.push(`${file} reads metaobject "${type}", which no definitions file defines`);
}
for (const [type, file] of referencedMetaobjects) {
  if (!definedMetaobjects.has(type)) crossErrors.push(`${file} references metaobject "${type}", which is not defined`);
}
for (const [id, file] of definedMetafields) {
  if (!usedMetafields.has(id)) crossErrors.push(`${file} defines ${id}, but no Liquid file reads it`);
}
for (const [type, file] of definedMetaobjects) {
  if (!usedMetaobjects.has(type) && !referencedMetaobjects.has(type)) {
    crossErrors.push(`${file} defines metaobject "${type}", but nothing reads or references it`);
  }
}
if (liquidFiles.length || definedMetafields.size) {
  report('cross-check', crossErrors, `${usedMetafields.size} metafields and ${usedMetaobjects.size} metaobject types read by Liquid are all defined`);
}

// 4. Markdown
const markdownFiles = [join(root, 'README.md'), ...(await list('recipes', '.md'))];
for (const file of markdownFiles) {
  let source;
  try {
    source = await read(file);
  } catch {
    continue;
  }
  const { errors, blocks } = await checkMarkdown(source, file, root);
  report(rel(file), errors, `${blocks} code blocks, links ok`);
}

if (total === 0) {
  console.error('Nothing to check.');
  process.exit(1);
}
console.log(`\n${total - failed}/${total} checks passed.`);
process.exit(failed ? 1 : 0);
