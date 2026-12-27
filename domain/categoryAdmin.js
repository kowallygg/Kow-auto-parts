import { migrateEngineIdentification } from './engineIdentification.js';
import { bodyworkSubcategories, categoryRegistry } from '../config/categories.js';
import { engineTree } from '../config/engineCatalog.js';

const engineId = 'motor';
const engineLabel = 'Motor și anexe';
const foldCategory = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const engineName = value => foldCategory(value).replace(/[_-]+/g, ' ').replace(/\s+/g, ' ') === 'motor si anexe';
const engineAlias = id => foldCategory(id) === engineId || engineName(String(id ?? '').replace(/^custom:/i, ''));
const otherBuiltIns = new Set(categoryRegistry.filter(row => row.id !== engineId).map(row => row.id));

// Only confirmed aliases of the complete category name are merged. A custom
// category with a different name (e.g. "Motor electric") keeps its own ID.
export function canonicalCategoryId(id, name, overrides = []) {
  if (!id || otherBuiltIns.has(id)) return id;
  if (engineAlias(id)) return engineId;
  const root = overrides.find(row => !row.parent && row.id === id);
  return engineName(root?.name || root?.label || name) ? engineId : id;
}

function findEngineNode(id, nodes = engineTree) {
  for (const row of nodes) {
    if (row.id === id) return row;
    const child = row.children && findEngineNode(id, row.children);
    if (child) return child;
  }
  return undefined;
}

export const isEngineBuiltIn = id => id === engineId || !!findEngineNode(id);

export function categoryTree(overrides = [], parent = null) {
  const parentId = canonicalCategoryId(parent, undefined, overrides);
  const engineChildren = parentId === engineId ? engineTree : findEngineNode(parentId)?.children;
  const builtIn = parentId == null ? categoryRegistry.map(row => ({ ...row, name: row.label, order: 0 }))
    : (parentId === 'caroserie' ? bodyworkSubcategories : engineChildren || []).map(row => ({ ...row, parent: parentId, order: 0 }));
  const original = new Map(builtIn.map(row => [row.id, row]));
  for (const change of overrides) {
    if (canonicalCategoryId(change.parent || null, undefined, overrides) !== parentId) continue;
    const id = parentId == null ? canonicalCategoryId(change.id, change.name, overrides) : change.id;
    // Keep the built-in root and its structure; a legacy duplicate cannot
    // rename, archive or replace it (or turn a built-in branch into a leaf).
    if (id === engineId && change.id !== engineId) continue;
    const existing = original.get(id);
    const name = id === engineId ? engineLabel : change.name || change.label || existing?.name;
    const merged = { ...existing, ...change, id, parent: parentId, name, label: name };
    if (existing && isEngineBuiltIn(id)) {
      merged.archived = false;
      if (existing.children) merged.children = existing.children;
    }
    original.set(id, merged);
  }
  return [...original.values()].filter(row => !row.archived).sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function mainCategoryRows(overrides = [], remembered = [], parts = []) {
  const builtIn = categoryTree(overrides);
  const result = new Map(builtIn.map(row => [row.id, row]));
  const add = (id, name) => {
    const canonical = canonicalCategoryId(id, name, overrides);
    if (!canonical || result.has(canonical)) return;
    result.set(canonical, { id: canonical, name, label: name });
  };
  for (const part of parts) add(part.category, part.categoryName || part.category);
  for (const item of remembered) {
    if (item.value && !builtIn.some(row => foldCategory(row.name) === foldCategory(item.value))) {
      add('custom:' + foldCategory(item.value), item.value);
    }
  }
  return [...result.values()];
}

// The same tree powers AddPart, browsing stock, and settings. The R20
// engineTree remains the only source of predefined engine IDs and labels.
export function engineCatalogTree(overrides = [], parent = engineId, ancestors = new Set()) {
  if (ancestors.has(parent)) return [];
  const seen = new Set([...ancestors, parent]);
  return categoryTree(overrides, parent).filter(row => !seen.has(row.id)).map(row => {
    const children = engineCatalogTree(overrides, row.id, seen);
    return row.children || children.length ? { ...row, children } : row;
  });
}

// Preserve all physical IDs, QR labels, prices, photos and assembly links.
// Only change the category metadata for a positively identified engine alias.
export function normalizePartCategory(part, overrides = []) {
  if (!part || typeof part !== 'object') return part;
  if (canonicalCategoryId(part.category, part.categoryName, overrides) !== engineId ||
      part.category === engineId && part.categoryName === engineLabel) return part;
  return { ...part, category: engineId, categoryName: engineLabel };
}

function mapChanged(rows, transform) {
  if (!Array.isArray(rows)) return rows;
  const next = rows.map(transform);
  return next.some((row, i) => row !== rows[i]) ? next : rows;
}

export function migrateEngineCategories(state, overrides = []) {
  const normalize = row => migrateEngineIdentification(normalizePartCategory(row, overrides));
  const record = row => {
    if (!row || typeof row !== 'object') return row;
    let next = normalize(row);
    for (const key of ['part', 'originalPart']) {
      if (row[key]) {
        const part = normalize(row[key]);
        if (part !== row[key]) next = { ...next, [key]: part };
      }
    }
    if (Array.isArray(row.assemblyItems)) {
      const items = mapChanged(row.assemblyItems, normalize);
      if (items !== row.assemblyItems) next = { ...next, assemblyItems: items };
    }
    return next;
  };
  let next = state;
  for (const key of ['stock', 'drafts', 'sales', 'archivedSales', 'archivedParts', 'trash', 'returnAudit', 'returnedDefects']) {
    const rows = mapChanged(state[key], record);
    if (rows !== state[key]) next = { ...next, [key]: rows };
  }
  const lastPart = normalize(state.lastPart);
  if (lastPart !== state.lastPart) next = { ...next, lastPart };
  return next;
}

// The old generic category screen stored custom children in separate
// AsyncStorage arrays. Copy only identified engine children into the admin
// catalog. Never remove the original arrays or overwrite an existing ID.
export function mergeLegacyEngineSubcategories(overrides, lists) {
  const known = new Set(overrides.map(row => row.id));
  const added = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const row of list) {
      if (!row?.id || typeof row.name !== 'string' || !row.name.trim() ||
          known.has(row.id) || isEngineBuiltIn(row.id)) continue;
      known.add(row.id);
      added.push({ id: row.id, name: row.name, parent: engineId, order: 0 });
    }
  }
  return added.length ? [...overrides, ...added] : overrides;
}

export function legacyEngineCategoryIds(overrides, parts, remembered) {
  const ids = new Set(['motor', 'custom:motor si anexe']);
  for (const row of overrides) {
    if (!row.parent && canonicalCategoryId(row.id, row.name, overrides) === engineId) ids.add(row.id);
  }
  for (const row of parts) {
    if (canonicalCategoryId(row?.category, row?.categoryName, overrides) === engineId) ids.add(row.category);
  }
  for (const row of remembered) {
    const id = 'custom:' + foldCategory(row.value);
    if (canonicalCategoryId(id, row.value, overrides) === engineId) ids.add(id);
  }
  return [...ids];
}

export function migrateEngineFieldScopes(fields, overrides = []) {
  return mapChanged(fields, field => {
    const category = canonicalCategoryId(field.category, undefined, overrides);
    return category !== field.category ? { ...field, category } : field;
  });
}

export function moveGenericCategory(state, ids, target, overrides) {
  const wanted = new Set(ids);
  const category = categoryTree(overrides).find(row => row.id === target);
  if (!category || !wanted.size) throw new Error('Selecție sau destinație invalidă.');
  const rows = state.stock.filter(part => wanted.has(part.id) && Number(part.quantity ?? 1) > 0);
  if (rows.length !== wanted.size || rows.some(part => part.subcategory || part.bodywork || part.baraFata ||
    part.ensemble || part.assemblyParentId || Object.keys(part.customFields || {}).length)) {
    throw new Error('Mutarea automată este permisă doar pieselor generale fără formular specific, ansamblu sau rubrici proprii.');
  }
  return { ...state, stock: state.stock.map(part => wanted.has(part.id) ? { ...part, category: target, categoryName: category.name } : part) };
}
