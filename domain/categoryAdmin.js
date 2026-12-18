import { bodyworkSubcategories, categoryRegistry } from '../config/categories.js';

export function categoryTree(overrides = [], parent = null) {
  const builtIn = parent == null ? categoryRegistry.map(row => ({ ...row, name: row.label, order: 0 }))
    : parent === 'caroserie' ? bodyworkSubcategories.map(row => ({ ...row, parent, order: 0 })) : [];
  const original = new Map(builtIn.map(row => [row.id, row]));
  for (const change of overrides.filter(row => (row.parent || null) === parent)) {
    original.set(change.id, { ...original.get(change.id), ...change, label: change.name });
  }
  return [...original.values()].filter(row => !row.archived).sort((a, b) => (a.order || 0) - (b.order || 0));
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
