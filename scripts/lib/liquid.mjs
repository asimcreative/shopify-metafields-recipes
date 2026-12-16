// Small, dependency-free checks for Shopify Liquid files.
//
// These are not a full Liquid parser. They catch the mistakes that break a
// theme upload or the theme editor: unbalanced block tags, a broken
// {% schema %} block and the deprecated {% include %} tag.

export const BLOCK_TAGS = new Set([
  'if', 'unless', 'case', 'for', 'tablerow', 'capture', 'form', 'paginate',
  'comment', 'raw', 'schema', 'style', 'stylesheet', 'javascript', 'doc',
]);

// Tags whose body is not Liquid: skip everything until the matching end tag.
export const OPAQUE_TAGS = new Set(['comment', 'raw', 'schema', 'stylesheet', 'javascript', 'doc']);

// Setting types that must have an "id".
const SETTING_TYPES_NEEDING_ID = new Set([
  'text', 'textarea', 'number', 'range', 'checkbox', 'select', 'radio', 'color',
  'color_background', 'color_scheme', 'color_scheme_group', 'font_picker',
  'image_picker', 'video', 'video_url', 'url', 'richtext', 'inline_richtext',
  'html', 'liquid', 'link_list', 'collection', 'collection_list', 'product',
  'product_list', 'blog', 'page', 'article', 'metaobject', 'metaobject_list',
  'text_alignment',
]);
const SIDEBAR_TYPES = new Set(['header', 'paragraph']);

/** 1-based line number of a character offset. */
export function lineOf(source, index) {
  return source.slice(0, index).split('\n').length;
}

/**
 * Yields { name, markup, index } for every {% tag %} outside opaque blocks.
 * Lines inside {% liquid %} are yielded as tags of their own.
 */
export function* tags(source) {
  const re = /\{%-?\s*([\s\S]*?)\s*-?%\}/g;
  let match;
  let opaque = null;
  while ((match = re.exec(source))) {
    const markup = match[1].trim();
    const name = markup.split(/\s+/)[0];
    if (opaque) {
      if (name === `end${opaque}`) {
        opaque = null;
        yield { name, markup, index: match.index };
      }
      continue;
    }
    if (name === 'liquid') {
      // Track where each line starts so errors point at the right line.
      let offset = match.index + match[0].indexOf('liquid') + 'liquid'.length;
      for (const line of markup.slice('liquid'.length).split('\n')) {
        const lineStart = offset;
        offset += line.length + 1;
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        yield { name: trimmed.split(/\s+/)[0], markup: trimmed, index: lineStart };
      }
      continue;
    }
    if (name.startsWith('#')) continue; // inline comment tag {% # note %}
    yield { name, markup, index: match.index };
    if (OPAQUE_TAGS.has(name)) opaque = name;
  }
  if (opaque) {
    yield { name: `__unclosed_${opaque}`, markup: '', index: source.length };
  }
}

/** Returns a list of error strings for unbalanced or deprecated tags. */
export function checkTags(source) {
  const errors = [];
  const stack = [];
  for (const { name, index } of tags(source)) {
    if (name.startsWith('__unclosed_')) {
      errors.push(`{% ${name.slice('__unclosed_'.length)} %} is never closed`);
      return errors;
    }
    if (name === 'include') {
      errors.push(`line ${lineOf(source, index)}: {% include %} is deprecated, use {% render %}`);
    }
    if (BLOCK_TAGS.has(name)) {
      stack.push({ name, index });
    } else if (name.startsWith('end') && BLOCK_TAGS.has(name.slice(3))) {
      const open = stack.pop();
      if (!open || open.name !== name.slice(3)) {
        errors.push(
          `line ${lineOf(source, index)}: {% ${name} %} does not match ` +
            (open ? `{% ${open.name} %} opened on line ${lineOf(source, open.index)}` : 'any open tag'),
        );
        return errors;
      }
    } else if (['else', 'elsif', 'when'].includes(name)) {
      const open = stack[stack.length - 1];
      const allowed = name === 'when' ? ['case'] : name === 'else' ? ['if', 'unless', 'case', 'for'] : ['if', 'unless'];
      if (!open || !allowed.includes(open.name)) {
        errors.push(`line ${lineOf(source, index)}: {% ${name} %} outside of ${allowed.join('/')}`);
      }
    }
  }
  for (const open of stack) {
    errors.push(`line ${lineOf(source, open.index)}: {% ${open.name} %} is never closed`);
  }
  return errors;
}

/** Output tags {{ }} must be closed on the same tag, never nested. */
export function checkOutputs(source) {
  const errors = [];
  const stripped = source.replace(/\{%-?\s*(raw|comment|schema|javascript|stylesheet)\s*-?%\}[\s\S]*?\{%-?\s*end\1\s*-?%\}/g, (m) =>
    m.replace(/[^\n]/g, ' '),
  );
  let depth = 0;
  for (let i = 0; i < stripped.length - 1; i += 1) {
    const pair = stripped[i] + stripped[i + 1];
    if (pair === '{{') {
      if (depth > 0) {
        errors.push(`line ${lineOf(stripped, i)}: "{{" opened inside another output tag`);
        return errors;
      }
      depth = 1;
      i += 1;
    } else if (pair === '}}' && depth > 0) {
      depth = 0;
      i += 1;
    }
  }
  if (depth > 0) errors.push('an output tag "{{" is never closed');
  return errors;
}

/** The file must start with a {% comment %} header that shows how to use it. */
export function checkHeader(source) {
  const errors = [];
  const header = source.match(/^\s*\{%-?\s*comment\s*-?%\}([\s\S]*?)\{%-?\s*endcomment\s*-?%\}/);
  if (!header) {
    errors.push('missing usage header: file must start with a {% comment %} block');
    return errors;
  }
  const body = header[1];
  const usage = body.indexOf('Usage:');
  if (usage === -1) {
    errors.push('usage header has no "Usage:" line');
  } else if (!/\{%-?\s*(render|section)\s+'/.test(body.slice(usage)) && !/Add section/i.test(body.slice(usage))) {
    errors.push('"Usage:" is not followed by a {% render %} / {% section %} example or theme editor steps');
  }
  if (!/Metafields?:|Metaobjects?:/.test(body)) {
    errors.push('usage header does not list the metafields or metaobjects it reads');
  }
  return errors;
}

function checkSettings(settings, where, errors) {
  if (settings === undefined) return 0;
  if (!Array.isArray(settings)) {
    errors.push(`${where}.settings must be an array`);
    return 0;
  }
  const ids = new Set();
  let count = 0;
  settings.forEach((setting, i) => {
    const at = `${where}.settings[${i}]`;
    if (!setting || typeof setting.type !== 'string') {
      errors.push(`${at} has no "type"`);
      return;
    }
    if (SIDEBAR_TYPES.has(setting.type)) {
      if (typeof setting.content !== 'string') errors.push(`${at} (${setting.type}) needs "content"`);
      return;
    }
    count += 1;
    if (SETTING_TYPES_NEEDING_ID.has(setting.type) || setting.id !== undefined) {
      if (typeof setting.id !== 'string' || !setting.id) errors.push(`${at} needs an "id"`);
      else if (ids.has(setting.id)) errors.push(`${at} duplicate id "${setting.id}"`);
      else ids.add(setting.id);
    }
    if (typeof setting.label !== 'string' || !setting.label) errors.push(`${at} needs a "label"`);

    if (setting.type === 'range') {
      const { min, max, step = 1, default: def } = setting;
      if (![min, max, step, def].every((n) => typeof n === 'number')) {
        errors.push(`${at} range needs numeric min, max, step and default`);
      } else {
        if (def < min || def > max) errors.push(`${at} default ${def} is outside ${min}-${max}`);
        if ((max - min) / step > 101) errors.push(`${at} has more than 101 steps`);
        if (Math.abs((def - min) / step - Math.round((def - min) / step)) > 1e-9) {
          errors.push(`${at} default ${def} is not on a step from ${min}`);
        }
      }
    }
    if (setting.type === 'select' || setting.type === 'radio') {
      const values = Array.isArray(setting.options) ? setting.options.map((o) => o && o.value) : [];
      if (values.length === 0) errors.push(`${at} needs "options"`);
      if (setting.default !== undefined && !values.includes(setting.default)) {
        errors.push(`${at} default "${setting.default}" is not one of the options`);
      }
    }
    if ((setting.type === 'metaobject' || setting.type === 'metaobject_list') && typeof setting.metaobject_type !== 'string') {
      errors.push(`${at} (${setting.type}) needs "metaobject_type"`);
    }
    if (setting.type === 'color' && setting.default !== undefined && !/^#[0-9a-f]{6}$/i.test(setting.default)) {
      errors.push(`${at} color default should be a 6-digit hex value`);
    }
  });
  return count;
}

/**
 * Validates the {% schema %} block. Sections need exactly one, snippets none.
 * Returns { errors, summary } where summary is null when there is no schema.
 */
export function checkSchema(source, isSection) {
  const errors = [];
  const found = [...source.matchAll(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/g)];
  if (!isSection) {
    if (found.length) errors.push('snippets must not contain a {% schema %} block');
    return { errors, summary: null };
  }
  if (found.length !== 1) {
    errors.push(`sections need exactly one {% schema %} block (found ${found.length})`);
    return { errors, summary: null };
  }
  let schema;
  try {
    schema = JSON.parse(found[0][1]);
  } catch (error) {
    errors.push(`schema is not valid JSON: ${error.message}`);
    return { errors, summary: null };
  }
  if (typeof schema.name !== 'string' || !schema.name) errors.push('schema needs a "name"');
  else if (schema.name.length > 25) errors.push(`schema name "${schema.name}" is longer than 25 characters`);

  let settings = checkSettings(schema.settings, 'schema', errors);
  const blockTypes = new Set();
  (schema.blocks || []).forEach((block, i) => {
    const at = `schema.blocks[${i}]`;
    if (typeof block.type !== 'string') errors.push(`${at} needs a "type"`);
    else if (blockTypes.has(block.type)) errors.push(`${at} duplicate block type "${block.type}"`);
    else blockTypes.add(block.type);
    if (!block.type?.startsWith('@') && typeof block.name !== 'string') errors.push(`${at} needs a "name"`);
    settings += checkSettings(block.settings, at, errors);
  });
  (schema.presets || []).forEach((preset, i) => {
    if (typeof preset.name !== 'string' || !preset.name) errors.push(`schema.presets[${i}] needs a "name"`);
    (preset.blocks || []).forEach((block, j) => {
      if (!blockTypes.has(block.type)) {
        errors.push(`schema.presets[${i}].blocks[${j}] uses unknown block type "${block.type}"`);
      }
    });
  });
  return {
    errors,
    summary: { settings, blocks: blockTypes.size, presets: (schema.presets || []).length },
  };
}

/**
 * Finds metafield references such as product.metafields.custom.size_chart or
 * shop.metafields.custom.cod_fee. Returns a Set of "owner.namespace.key".
 */
export function metafieldReferences(source) {
  const refs = new Set();
  const re = /\b(product|variant|collection|shop|page|article|blog|customer|order|location|market)\.metafields\.([a-z0-9_]+)\.([a-z0-9_]+)/g;
  let match;
  while ((match = re.exec(source))) {
    refs.add(`${match[1]}.${match[2]}.${match[3]}`);
  }
  // selected_or_first_available_variant.metafields... counts as a variant reference.
  const variantRe = /\b(?:selected_or_first_available_variant|selected_variant|current_variant)\.metafields\.([a-z0-9_]+)\.([a-z0-9_]+)/g;
  while ((match = variantRe.exec(source))) {
    refs.add(`variant.${match[1]}.${match[2]}`);
  }
  return refs;
}

/** Finds metaobject types read with shop.metaobjects.<type> or "metaobject_type" settings. */
export function metaobjectReferences(source) {
  const refs = new Set();
  for (const match of source.matchAll(/\bshop\.metaobjects\.([a-z0-9_]+)/g)) refs.add(match[1]);
  for (const match of source.matchAll(/"metaobject_type"\s*:\s*"([a-z0-9_]+)"/g)) refs.add(match[1]);
  return refs;
}
