import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { anchors, checkMarkdown, codeBlocks, links, slugify } from '../scripts/lib/markdown.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const file = fileURLToPath(new URL('../README.md', import.meta.url));

test('code blocks are extracted with their language', () => {
  const src = 'a\n```liquid\n{{ x }}\n```\n\n```json\n{}\n```\n';
  assert.deepEqual(codeBlocks(src).map((b) => [b.lang, b.code, b.line]), [
    ['liquid', '{{ x }}', 2],
    ['json', '{}', 6],
  ]);
});

test('slugs follow GitHub heading anchors', () => {
  assert.equal(slugify('1. Size chart (metaobject)'), '1-size-chart-metaobject');
  assert.equal(slugify('`custom.faqs` & JSON-LD'), 'customfaqs--json-ld');
  assert.deepEqual([...anchors('# A\n## A\n```\n# not a heading\n```\n')], ['a', 'a-1']);
});

test('links outside inline code and fences are found', () => {
  const src = '[a](x.md) `[b](y.md)`\n```\n[c](z.md)\n```\n[d](#top "title")';
  assert.deepEqual(links(src).map((l) => l.target), ['x.md', '#top']);
});

test('broken samples and links are reported', async () => {
  const src = [
    '# Title',
    '[ok](#title) [bad](#nope) [file](package.json) [missing](nope.md) [web](https://example.com)',
    '```liquid',
    '{% if a %}',
    '```',
    '```json',
    '{ "a": 1, }',
    '```',
  ].join('\n');
  const { errors, blocks } = await checkMarkdown(src, file, root);
  assert.equal(blocks, 2);
  assert.equal(errors.length, 4);
  assert.match(errors.join('\n'), /#nope/);
  assert.match(errors.join('\n'), /nope\.md/);
  assert.match(errors.join('\n'), /liquid sample at line 3/);
  assert.match(errors.join('\n'), /json sample at line 6/);
});
