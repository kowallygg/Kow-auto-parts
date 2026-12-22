import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canonicalCategoryId, categoryTree, engineCatalogTree, mainCategoryRows,
  migrateEngineCategories, migrateEngineFieldScopes, legacyEngineCategoryIds, mergeLegacyEngineSubcategories,
} from '../domain/categoryAdmin.js';
import { engineScopeMatches } from '../config/engineCatalog.js';

const alias = 'custom:legacy-engine';
const overrides = [
  { id: alias, parent: null, name: 'Motor și anexe', order: 1 },
  { id: 'motor', parent: null, name: 'Motor și anexe', archived: true },
  { id: 'custom:ev', parent: null, name: 'Motor electric', order: 2 },
];
const oldPart = {
  id: 'physical-1', qrCode: 'KOW-327', category: alias, categoryName: 'Motor și anexe',
  subcategory: 'pompa_tandem', quantity: 1, price: '270 RON',
  photos: ['file:///pump.png'], location: 'Raft 2', assemblyParentId: 'physical-0',
  assemblySlot: 'anexa-pompa_tandem', donorCarId: 'car-1',
};

test('R21 single root: canonical, accented and memorized aliases cannot hide Motor', () => {
  const saved = [{ value: ' MOTOR SI ANEXE ' }, { value: 'Motor și anexe' }, { value: 'Motor electric' }];
  const root = mainCategoryRows(overrides, saved, [oldPart, { category: 'motor_si_anexe' }]);
  assert.equal(root.filter(x => x.label === 'Motor și anexe').length, 1);
  assert.equal(root.find(x => x.label === 'Motor și anexe').id, 'motor');
  assert.ok(root.some(x => x.id === 'custom:ev'));
  assert.ok(!root.some(x => x.id === alias || x.id === 'motor_si_anexe'));
  assert.equal(canonicalCategoryId('custom:motor si anexe'), 'motor');
  assert.equal(canonicalCategoryId('custom:ev', 'Motor electric', overrides), 'custom:ev');
  assert.equal(canonicalCategoryId('caroserie', 'Motor și anexe', overrides), 'caroserie');
});

test('R21 complete tree is available even without stock and to the generic registry', () => {
  assert.deepEqual(categoryTree([], 'motor').map(x => x.id), ['engine_root', 'engine_accessories']);
  assert.deepEqual(categoryTree(overrides, alias).map(x => x.id), ['engine_root', 'engine_accessories']);
  const [motor, accessories] = engineCatalogTree(overrides);
  assert.equal(motor.children.length, 7);
  assert.deepEqual(accessories.children.map(x => x.children.length), [7, 16, 13, 15, 4, 3, 5]);
  assert.equal(categoryTree([], 'injectie').length, 7);
  assert.equal(new Set([...motor.children, ...accessories.children.flatMap(x => x.children)].map(x => x.id)).size, 70);
  assert.ok(engineScopeMatches(oldPart, accessories.children[0]));
  assert.ok(!engineScopeMatches(oldPart, motor));
  assert.ok(categoryTree([], 'caroserie').some(x => x.id === 'bara_fata'));
});

test('R21 built-in folders remain navigable; old custom subcategories retain their own IDs', () => {
  const [motor, accessories, custom] = engineCatalogTree([...overrides,
    { id: 'engine_root', parent: alias, name: 'Motor', archived: true, children: [] },
    { id: 'engine_accessories', parent: 'motor', name: 'Anexe motor', archived: true },
    { id: 'custom_old_7', parent: alias, name: 'Piesă motor specială' },
  ]);
  assert.equal(motor.children.length, 7);
  assert.equal(accessories.children.length, 7);
  assert.equal(custom.id, 'custom_old_7');
});

test('R21 migration preserves all other record fields, references and QR; repeat is a no-op', () => {
  const unrelated = { id: 'body-1', category: 'caroserie', quantity: 2, qrCode: 'KOW-99' };
  const expected = { ...oldPart, category: 'motor' };
  const state = {
    version: 1, stock: [oldPart, unrelated], drafts: [oldPart], lastPart: oldPart,
    sales: [{ id: 'sale-1', originalPart: oldPart, assemblyItems: [oldPart], total: 250 }],
    archivedSales: [{ originalPart: oldPart }], archivedParts: [{ part: oldPart }],
    trash: [{ part: oldPart }], returnedDefects: [{ part: oldPart }],
    returnAudit: [{ originalPart: oldPart }], usedQr: ['KOW-327', 'KOW-99'],
  };
  const next = migrateEngineCategories(state, overrides);
  assert.deepEqual(next.stock[0], expected);
  assert.equal(next.stock[1], unrelated);
  assert.equal(next.usedQr, state.usedQr);
  assert.equal(next.stock[0].photos, oldPart.photos);
  assert.deepEqual(next.drafts[0], expected);
  assert.deepEqual(next.lastPart, expected);
  assert.deepEqual(next.sales[0].originalPart, expected);
  assert.deepEqual(next.sales[0].assemblyItems[0], expected);
  assert.equal(next.sales[0].total, 250);
  for (const key of ['archivedParts', 'trash', 'returnedDefects']) assert.deepEqual(next[key][0].part, expected);
  for (const key of ['archivedSales', 'returnAudit']) assert.deepEqual(next[key][0].originalPart, expected);
  assert.equal(state.stock[0].category, alias);
  assert.equal(migrateEngineCategories(next, overrides), next);
});

test('R21 custom field scopes follow engine aliases without changing field identity', () => {
  const field = { id: 'custom-field', label: 'Detalii verificare', category: alias, subcategory: 'pompa_tandem' };
  const other = { id: 'custom-other', category: 'caroserie' };
  const next = migrateEngineFieldScopes([field, other], overrides);
  assert.deepEqual(next[0], { ...field, category: 'motor' });
  assert.equal(next[1], other);
  assert.equal(migrateEngineFieldScopes(next, overrides), next);
});

test('R21 copies legacy custom subcategories without overwriting IDs or modifying the legacy list', () => {
  const ids = legacyEngineCategoryIds(overrides, [oldPart], [{ value: 'Motor și anexe' }, { value: 'Motor electric' }]);
  assert.ok(ids.includes(alias));
  assert.ok(ids.includes('motor'));
  assert.ok(!ids.includes('custom:ev'));
  const custom = { id: 'custom_legacy_22', name: 'Anexă personalizată', icon: 'custom' };
  const oldList = [{ id: 'engine_root', name: 'Motor' }, custom];
  const next = mergeLegacyEngineSubcategories(overrides, [oldList, oldList]);
  assert.equal(next.length, overrides.length + 1);
  assert.deepEqual(next.at(-1), { id: custom.id, name: custom.name, parent: 'motor', order: 0 });
  assert.equal(mergeLegacyEngineSubcategories(next, [oldList]), next);
  assert.equal(engineCatalogTree(next).at(-1).id, custom.id);
  assert.equal(oldList[1], custom);
});
