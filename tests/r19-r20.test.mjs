import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineTree, engineScopeMatches, engineArt } from '../config/engineCatalog.js';
import { engineSlots, coreSlots, turboModes } from '../config/engineForms.js';
import { applyAssemblyPlan, sellEnsemble, returnEnsemble } from '../domain/ensemble.js';
import { sellPart, migrate } from '../domain/inventory.js';
import { actOnTrash, returnSale } from '../domain/history.js';
import { deleteListings, resetSalesHistory } from '../domain/stockAdministration.js';
import { moveLocations } from '../domain/adminInventory.js';
import { validateSnapshot } from '../domain/portableBackup.js';

const part = (id, subcategory, fields = {}) => ({ id, qrCode: id, quantity: 1, category: 'motor', partName: id, subcategory, ...fields });
const baseline = (...stock) => migrate({ stock, sales: [], usedQr: [] });
const buildMotor = () => applyAssemblyPlan(baseline(part('KOW-110', 'motor_complet', { ensemble: true })),
  'KOW-110', [...coreSlots.slice(0, 3).map((slot, i) => ({ slot: slot.id, part: part('KOW-11' + (i + 1), slot.subcategory) })),
    { slot: 'anexa-alternator', part: part('KOW-114', 'alternator', { photos: ['file:///alternator.png'] }) }]);
const request = (id, ids, patch = {}) => ({ id, partId: 'KOW-110', assemblyIds: ids, quantity: 1,
  unitPrice: 300, customerName: 'Client', customerPhone: '0711', ...patch });

test('R20 catalogul are 7 subcategorii Motor, 7 grupe și 63 anexe unice', () => {
  const [motor, annexes] = engineTree;
  assert.equal(motor.children.length, 7);
  assert.deepEqual(annexes.children.map(row => row.children.length), [7, 16, 13, 15, 4, 3, 5]);
  assert.equal(new Set([...motor.children, ...annexes.children.flatMap(row => row.children)].map(row => row.id)).size, 70);
  assert.ok(engineScopeMatches({ subcategory: 'distributie' }, motor));
  assert.ok(!engineScopeMatches({ subcategory: 'distributie' }, annexes));
  assert.ok(engineScopeMatches({ subcategory: 'pompa_tandem' }, annexes.children[0]));
  assert.equal(engineArt('motor_gol'), 'motor_gol');
  assert.equal(engineArt('pompa_tandem'), undefined);
});

test('R19 coșul nu desparte ansamblul și recuperează grupul cu aceleași identități', () => {
  const state = buildMotor();
  assert.throws(() => deleteListings(state, ['KOW-112']), /despărți/);
  const moved = deleteListings(state, state.stock.map(row => row.id));
  assert.equal(moved.stock.length, 0);
  assert.equal(moved.trash.length, 5);
  assert.throws(() => actOnTrash(moved, moved.trash[0].id, 'delete'), /ansamblul/);
  const restored = actOnTrash(moved, moved.trash[0].id, 'recover');
  assert.deepEqual(restored.stock, state.stock);
  assert.deepEqual(restored.usedQr, state.usedQr);
});

test('R20 vânzarea anexei păstrează restul și resetarea istoricului nu resuscitează piesa', () => {
  const state = buildMotor();
  assert.throws(() => sellEnsemble(state, request('S0', ['KOW-114'], { dismantleRemaining: true }), sellPart), /numai/);
  const sold = sellEnsemble(state, request('S1', ['KOW-114']), sellPart);
  assert.equal(sold.sales[0].totalRon, 300);
  assert.equal(sold.drafts.length, 0);
  assert.equal(sold.stock.find(row => row.id === 'KOW-110').quantity, 1);
  const reset = resetSalesHistory({ ...sold, expenses: [{ id: 'preserve' }] });
  assert.equal(reset.sales.length, 0);
  assert.equal(reset.stock.find(row => row.id === 'KOW-114').quantity, 0);
  assert.equal(reset.expenses[0].id, 'preserve');
  const returned = returnEnsemble(sold, 'S1', { reason: 'Retur', destination: 'stock' }, returnSale);
  assert.equal(returned.stock.find(row => row.id === 'KOW-114').assemblyParentId, 'KOW-110');
  assert.equal(returned.sales.length, 0);
});

test('R20 blocul vândut oprește revânzarea motorului și accesoriile pot deveni ciorne', () => {
  const state = buildMotor();
  const sold = sellEnsemble(state, request('S1', ['KOW-111']), sellPart);
  assert.throws(() => sellEnsemble(sold, request('S2', ['KOW-110']), sellPart), /deja vândută/);
  const moved = sellEnsemble(state, request('S3', ['KOW-111'], { dismantleRemaining: true }), sellPart);
  assert.equal(moved.stock.find(row => row.id === 'KOW-110').quantity, 0);
  assert.deepEqual(new Set(moved.drafts.map(row => row.id)), new Set(['KOW-112', 'KOW-113', 'KOW-114']));
  assert.deepEqual(moved.drafts.find(row => row.id === 'KOW-114').photos, ['file:///alternator.png']);
  assert.doesNotThrow(() => validateSnapshot({ inventory: moved, settings: {} }));
});

test('R20 turbo are 1–4 sloturi și o singură locație inclusiv la mutarea din Setări', () => {
  const turbo = part('KOW-115', 'turbosuflanta', { ensemble: true, location: 'Depozit' });
  assert.deepEqual(turboModes.map(mode => engineSlots({ ...turbo, bodywork: { fields: { 'Configurație turbo': mode } } }).length), [1, 2, 3, 4]);
  const built = applyAssemblyPlan(baseline(turbo), turbo.id, [{ slot: 'turbo-1', part:
    part('KOW-116', 'turbosuflanta', { engineLeaf: true, location: 'Afară' }) }]);
  assert.equal(built.stock.find(row => row.id === 'KOW-116').location, 'Depozit');
  assert.throws(() => moveLocations(built, ['KOW-116'], { locationType: 'Afară' }), /toate turbinele/);
  const moved = moveLocations(built, [turbo.id, 'KOW-116'], { locationType: 'Afară' });
  assert.deepEqual(moved.stock.map(row => row.locationType), ['Afară', 'Afară']);
});
