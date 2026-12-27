import test from 'node:test';
import assert from 'node:assert/strict';
import { engineEntries, engineGroups } from '../config/engineCatalog.js';
import { engineSchema } from '../config/engineForms.js';
import { engineIdentification, compatibleEngineCodes } from '../domain/engineIdentification.js';
import { migrateEngineCategories } from '../domain/categoryAdmin.js';
import { inheritAssemblyValues, applyAssemblyPlan, sellEnsemble, returnEnsemble } from '../domain/ensemble.js';
import { matchesStockFilters } from '../domain/inventoryFilters.js';
import { matchesPart } from '../partSearch.js';

test('R22 fiecare frunză are configurație dedicată și ID stabil', () => {
  assert.equal(Object.keys(engineEntries).length, 70);
  assert.deepEqual(engineGroups.map(group => group.children.length), [7, 16, 13, 15, 4, 3, 5]);
  for (const id of Object.keys(engineEntries)) assert.equal(engineSchema(id).id, id);
  assert.equal(engineSchema('bloc_motor').fields, undefined);
});

test('R22 migrarea păstrează caracteristicile istorice fără să ghicească unitatea', () => {
  const part = { id: 'legacy', category: 'motor', subcategory: 'bloc_motor', bodywork: {
    fields: { Cilindree: '1995 cm³', 'Putere (CP/kW)': '190' },
  } };
  const migrated = migrateEngineCategories({ stock: [part] });
  const result = migrated.stock[0];
  assert.equal(result.displacementCc, '1995');
  assert.equal(result.power, undefined);
  assert.equal(part.bodywork, result.bodywork);
  assert.equal(engineIdentification({ ...part, bodywork: { fields: { 'Putere (CP/kW)': '190 CP' } } }).power, '190 CP');
  assert.equal(migrateEngineCategories(migrated), migrated);
});

test('R22 compatibilitățile sunt distincte, căutabile și nu sunt moștenite implicit', () => {
  const parent = { category: 'motor', engineCode: 'N47', displacementCc: '1995', power: '130 kW', fuelType: 'Diesel',
    carMake: 'BMW', compatibleEngineCodes: ['B47', 'M47'], color: 'Albastru' };
  const own = ['D 20'];
  const child = inheritAssemblyValues({ category: 'motor', compatibleEngineCodes: own }, parent);
  assert.equal(child.engineCode, 'N47');
  assert.equal(child.power, '130 kW');
  assert.equal(child.fuelType, 'Diesel');
  assert.equal(child.color, undefined);
  assert.equal(child.compatibleEngineCodes, own);
  assert.deepEqual(compatibleEngineCodes(['B47', ' b 47 ', ' N47 '], 'N47'), ['B47']);
  assert.ok(matchesPart(child, 'D20'));
  assert.ok(matchesStockFilters(child, { engineCode: ['D20'] }));
  assert.ok(!matchesStockFilters(child, { engineCode: ['B47'] }));
});

test('R22 planul inline păstrează identitatea la editare și respinge QR-ul duplicat atomic', () => {
  const parent = { id: 'KOW-1000', qrCode: 'KOW-1000', category: 'motor', subcategory: 'motor_complet',
    ensemble: true, quantity: 1, engineCode: 'N47' };
  const state = { stock: [parent], usedQr: [parent.qrCode], drafts: [], sales: [], archivedSales: [],
    archivedParts: [], trash: [], returnAudit: [], returnedDefects: [] };
  const part = { id: 'injector-1', quantity: 1, category: 'motor', subcategory: 'injector', qrCode: 'KOW-1001' };
  const add = { slot: 'anexa-injector', part };
  assert.throws(() => applyAssemblyPlan(state, parent.id, [add, {
    slot: 'anexa-injector/2', part: { ...part, id: 'injector-2' },
  }]), /QR/);
  assert.equal(state.stock.length, 1);
  const added = applyAssemblyPlan(state, parent.id, [add]);
  const edited = applyAssemblyPlan(added, parent.id, [{ id: part.id, slot: add.slot, commercial: { price: '12', currency: 'EUR' } }]);
  assert.equal(edited.stock.length, 2);
  assert.equal(edited.stock[1].price, '12 EUR');
  assert.equal(edited.stock[1].qrCode, part.qrCode);
  assert.equal(edited.stock[1].assemblyParentId, parent.id);
});

test('R22 grupul de exemplare identice păstrează cantitatea și nu partajează QR între unități', async () => {
  const { priceTotals } = await import('../domain/priceTotals.js');
  const { sellPart, unitsOf } = await import('../domain/inventory.js');
  const { returnSale } = await import('../domain/history.js');
  const engine = { id: 'engine', category: 'motor', subcategory: 'motor_complet', quantity: 1, ensemble: true };
  const state = { stock: [engine], usedQr: [], drafts: [], sales: [], archivedSales: [],
    archivedParts: [], trash: [], returnAudit: [], returnedDefects: [] };
  const part = { id: 'batch', category: 'motor', subcategory: 'injector', inlineBatch: true, quantity: 4, price: '12 EUR' };
  const slot = 'anexa-injector';
  const next = applyAssemblyPlan(state, engine.id, [{ slot, part }]);
  assert.equal(next.stock[1].quantity, 4);
  assert.equal(new Set(unitsOf(next.stock[1]).map(row => row.id)).size, 4);
  assert.equal(priceTotals(next.stock.slice(1)).totals.EUR, 48);
  const sold = sellEnsemble(next, { id: 'batch-sale', partId: part.id, quantity: 1, unitPrice: 12, currency: 'EUR',
    exchangeRate: 5, customerName: 'Test', customerPhone: '0700000000' }, sellPart);
  assert.equal(sold.stock[1].quantity, 3);
  const returned = returnEnsemble(sold, 'batch-sale', { destination: 'stock', reason: 'Retur de test' }, returnSale);
  assert.equal(returned.stock[1].quantity, 4);
  assert.equal(returned.stock[1].qrCode, undefined);
  assert.throws(() => applyAssemblyPlan(state, engine.id, [{ slot, part: { ...part, qrCode: 'KOW-4701' } }]), /QR individual/);
});
