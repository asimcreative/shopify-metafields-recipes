// Validates the metafield and metaobject definitions in definitions/*.json.
//
// Each file describes what a recipe needs you to create under
// Settings > Custom data in Shopify admin. The shape follows the Admin
// GraphQL inputs (metaobjectDefinitionCreate / metafieldDefinitionCreate) so
// the values can be reused in a script, with one difference: references to a
// metaobject definition use "metaobjectType" (the type handle) instead of a
// definition ID, because IDs differ from store to store.

export const BASE_TYPES = new Set([
  'boolean', 'color', 'date', 'date_time', 'dimension', 'id', 'json', 'link',
  'money', 'multi_line_text_field', 'number_decimal', 'number_integer', 'rating',
  'rich_text_field', 'single_line_text_field', 'url', 'volume', 'weight',
  'collection_reference', 'customer_reference', 'company_reference',
  'file_reference', 'metaobject_reference', 'mixed_reference', 'page_reference',
  'product_reference', 'product_taxonomy_value_reference', 'variant_reference',
]);

// Types that can also be used as list.<type>.
export const LIST_TYPES = new Set([
  'collection_reference', 'color', 'customer_reference', 'date', 'date_time',
  'dimension', 'file_reference', 'link', 'metaobject_reference', 'mixed_reference',
  'number_decimal', 'number_integer', 'page_reference', 'product_reference',
  'product_taxonomy_value_reference', 'rating', 'single_line_text_field', 'url',
  'variant_reference', 'volume', 'weight',
]);

export const OWNER_TYPES = {
  PRODUCT: 'product',
  PRODUCTVARIANT: 'variant',
  COLLECTION: 'collection',
  SHOP: 'shop',
  PAGE: 'page',
  ARTICLE: 'article',
  BLOG: 'blog',
  CUSTOMER: 'customer',
  ORDER: 'order',
  LOCATION: 'location',
  MARKET: 'market',
};

/** True when the type is a known metafield type or list of one. */
export function isKnownType(type) {
  if (typeof type !== 'string') return false;
  if (type.startsWith('list.')) return LIST_TYPES.has(type.slice(5));
  return BASE_TYPES.has(type);
}

function isMetaobjectRef(type) {
  return type === 'metaobject_reference' || type === 'list.metaobject_reference';
}

function checkValidations(validations, at, errors) {
  if (validations === undefined) return;
  if (!Array.isArray(validations)) {
    errors.push(`${at}.validations must be an array`);
    return;
  }
  validations.forEach((v, i) => {
    if (!v || typeof v.name !== 'string' || typeof v.value !== 'string') {
      errors.push(`${at}.validations[${i}] needs string "name" and "value" (the Admin API expects strings)`);
      return;
    }
    if (v.name === 'choices' || v.name === 'file_type_options') {
      try {
        if (!Array.isArray(JSON.parse(v.value))) throw new Error('not an array');
      } catch {
        errors.push(`${at}.validations[${i}] "${v.name}" value must be a JSON array string`);
      }
    }
    if ((v.name === 'list.min' || v.name === 'list.max') && !/^\d+$/.test(v.value)) {
      errors.push(`${at}.validations[${i}] "${v.name}" value must be a whole number, found "${v.value}"`);
    }
  });
  // A minimum above the maximum makes every value invalid. Only numeric pairs
  // are compared: "min" and "max" of a date field are dates.
  for (const [lowName, highName] of [['min', 'max'], ['list.min', 'list.max']]) {
    const low = validations.find((v) => v?.name === lowName)?.value;
    const high = validations.find((v) => v?.name === highName)?.value;
    const numeric = (value) => typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value);
    if (numeric(low) && numeric(high) && Number(low) > Number(high)) {
      errors.push(`${at}.validations "${lowName}" (${low}) is above "${highName}" (${high})`);
    }
  }
}

function checkField(field, at, errors) {
  if (!field || typeof field !== 'object') {
    errors.push(`${at} must be an object`);
    return;
  }
  if (typeof field.name !== 'string' || !field.name) errors.push(`${at} needs a "name"`);
  if (!isKnownType(field.type)) errors.push(`${at} has unknown type "${field.type}"`);
  if (isMetaobjectRef(field.type) && typeof field.metaobjectType !== 'string') {
    errors.push(`${at} (${field.type}) needs "metaobjectType"`);
  }
  if (!isMetaobjectRef(field.type) && field.metaobjectType !== undefined) {
    errors.push(`${at} has "metaobjectType" but is not a metaobject reference`);
  }
  if (field.description !== undefined && typeof field.description !== 'string') {
    errors.push(`${at}.description must be a string`);
  }
  checkValidations(field.validations, at, errors);
}

/**
 * Validates one parsed definitions file. Returns { errors, metafields,
 * metaobjects, references } so the caller can cross-check files and Liquid.
 */
export function checkDefinitionFile(data, expectedRecipe) {
  const errors = [];
  const metafields = new Set();
  const metaobjects = new Set();
  const references = new Set();
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { errors: ['file must contain a JSON object'], metafields, metaobjects, references };
  }
  if (data.recipe !== expectedRecipe) {
    errors.push(`"recipe" should be "${expectedRecipe}" (the file name), found "${data.recipe}"`);
  }
  const mo = data.metaobjects ?? [];
  const mf = data.metafields ?? [];
  if (!Array.isArray(mo) || !Array.isArray(mf)) {
    errors.push('"metaobjects" and "metafields" must be arrays');
    return { errors, metafields, metaobjects, references };
  }
  if (mo.length + mf.length === 0) errors.push('defines no metaobjects or metafields');

  mo.forEach((def, i) => {
    const at = `metaobjects[${i}]`;
    if (typeof def.type !== 'string' || !/^[a-z0-9_-]{3,255}$/.test(def.type)) {
      errors.push(`${at}.type must be 3-255 lowercase letters, digits, "_" or "-"`);
    } else if (metaobjects.has(def.type)) {
      errors.push(`${at} duplicate type "${def.type}"`);
    } else {
      metaobjects.add(def.type);
    }
    if (typeof def.name !== 'string' || !def.name) errors.push(`${at} needs a "name"`);
    if (def.access?.storefront !== 'PUBLIC_READ') {
      errors.push(`${at}.access.storefront must be "PUBLIC_READ", otherwise Liquid cannot read the entries`);
    }
    const fields = def.fieldDefinitions;
    if (!Array.isArray(fields) || fields.length === 0) {
      errors.push(`${at}.fieldDefinitions must be a non-empty array`);
      return;
    }
    const keys = new Set();
    fields.forEach((field, j) => {
      const fat = `${at}.fieldDefinitions[${j}]`;
      if (typeof field?.key !== 'string' || !/^[a-z0-9_]{2,64}$/.test(field.key)) {
        errors.push(`${fat}.key must be 2-64 lowercase letters, digits or "_"`);
      } else if (keys.has(field.key)) {
        errors.push(`${fat} duplicate key "${field.key}"`);
      } else {
        keys.add(field.key);
      }
      checkField(field, fat, errors);
      if (field?.metaobjectType) references.add(field.metaobjectType);
    });
    if (def.displayNameKey !== undefined && !keys.has(def.displayNameKey)) {
      errors.push(`${at}.displayNameKey "${def.displayNameKey}" is not one of its fields`);
    }
  });

  mf.forEach((def, i) => {
    const at = `metafields[${i}]`;
    const owner = OWNER_TYPES[def.ownerType];
    if (!owner) errors.push(`${at}.ownerType "${def.ownerType}" is not one of ${Object.keys(OWNER_TYPES).join(', ')}`);
    if (typeof def.namespace !== 'string' || !/^[a-z0-9_-]{3,255}$/.test(def.namespace)) {
      errors.push(`${at}.namespace must be 3-255 lowercase letters, digits, "_" or "-"`);
    }
    if (typeof def.key !== 'string' || !/^[a-z0-9_-]{2,64}$/.test(def.key)) {
      errors.push(`${at}.key must be 2-64 lowercase letters, digits, "_" or "-"`);
    }
    checkField(def, at, errors);
    if (def.metaobjectType) references.add(def.metaobjectType);
    if (owner && def.namespace && def.key) {
      const id = `${owner}.${def.namespace}.${def.key}`;
      if (metafields.has(id)) errors.push(`${at} duplicate metafield ${id}`);
      metafields.add(id);
    }
  });

  return { errors, metafields, metaobjects, references };
}
