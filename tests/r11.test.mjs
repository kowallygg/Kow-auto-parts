import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { frontSlots } from '../config/frontAssembly.js';
import { applyAssemblyPlan, detachAssemblyPart, dismantleAssembly, ensembleDescendants, ensembleFinances, ensembleState,
  isAssemblyStockAvailable, linkAssemblyPart, returnEnsemble, sellEnsemble } from '../domain/ensemble.js';
import { availableComponents, migrate, projectedAccessories, putPart, sellPart, stockSummary } from '../domain/inventory.js';
import { returnSale } from '../domain/history.js';
import { makeListing } from '../domain/listing.js';
import { matchesPart } from '../partSearch.js';

const root = { id: 'FRONT', qrCode: 'FRONT', ensemble: true, subcategory: 'fata_completa', partName: 'Față completă',
  category: 'caroserie', location: 'Depozit', lotId: 'ROOT', quantity: 1, price: '1000 RON', assemblyCost: '500' };
const lamp = { id: 'LAMP', qrCode: 'LAMP', subcategory: 'faruri', partName: 'Far stânga',
  category: 'caroserie', location: 'Raft 2', lotId: 'LAMPS', quantity: 1, price: '300 RON', photos: ['file:///lamp.png'],
  bodywork: { id: 'faruri', components: [{ id: 'ballast', name: 'Balast', codes: ['BAL-001'], photos: ['file:///ballast.png'] }] } };
const grille = { id: 'GRILLE', qrCode: '', subcategory: 'grila', partName: 'Grilă', category: 'caroserie', quantity: 1 };
const baseline = () => migrate({ stock: [structuredClone(root), structuredClone(lamp)], sales: [], usedQr: [] });
const build = () => applyAssemblyPlan(baseline(), 'FRONT', [{ id: 'LAMP', slot: 'headlight_left' }, { part: grille, slot: 'grille' }]);
const request = (id, patch = {}) => ({ id, partId: 'FRONT', quantity: 1, unitPrice: 300, customerName: 'Client', customerPhone: '0711', ...patch });
const restore = (state, id, patch = {}) => returnEnsemble(state, id, { reason: 'Retur', destination: 'stock', ...patch }, returnSale);

test('R11 păstrează o singură identitate la asociere și validează pozițiile, ciclurile și QR-urile', () => {
  const state = build();
  const linked = ensembleDescendants(state.stock, 'FRONT');
  assert.deepEqual(linked.map(item => item.id), ['LAMP', 'GRILLE']);
  assert.equal(linked[0].lotId, 'LAMPS');
  assert.equal(linked[0].location, 'Raft 2');
  assert.equal(linked[1].location, 'Depozit');
  assert.equal(linked[1].qrCode, '');
  assert.equal(stockSummary(state.stock).quantity, 1);
  assert.throws(() => linkAssemblyPart(state, 'LAMP', 'FRONT', 'cycle'), /circulară/);
  assert.throws(() => applyAssemblyPlan(state, 'FRONT', [{ slot: 'other', part: { ...grille, id: 'OTHER', qrCode: 'LAMP' } }]), /QR/);
  assert.throws(() => applyAssemblyPlan(state, 'FRONT', [{ slot: 'headlight_left', part: { ...grille, id: 'DUP' } }]), /ocupată/);
  assert.equal(state.stock.length, 3);
  assert.equal(state.stock[0].assemblyHistory[0].type, 'Creare');
  const virtual = projectedAccessories(linked[0])[0];
  assert.ok(matchesPart(virtual, 'bal001'));
  assert.ok(matchesPart(linked[0], 'bal001'));
  assert.equal(virtual.id, 'LAMP/1/ballast');
});

test('R11 vinde doar selecția fizică, înregistrează o singură încasare și reasociază după retur', () => {
  const state = build();
  const sold = sellEnsemble(state, request('S1', { assemblyIds: ['LAMP'] }), sellPart);
  assert.equal(sold.sales.length, 1);
  assert.equal(sold.sales[0].totalRon, 300);
  assert.equal(sold.sales[0].lotId, 'LAMPS');
  assert.equal(stockSummary(sold.stock).quantity, 1);
  assert.equal(ensembleState(sold.stock, sold.stock[0]).incomplete, true);
  assert.equal(ensembleFinances(sold.stock, sold.sales, sold.stock[0]).toRecover, 200);
  assert.equal(sellEnsemble(sold, request('S1', { assemblyIds: ['LAMP'] }), sellPart), sold);
  const returned = restore(sold, 'S1');
  const parent = returned.stock.find(item => item.id === 'FRONT');
  assert.equal(ensembleState(returned.stock, parent).incomplete, true);
  assert.equal(ensembleState(returned.stock, parent).available, 2);
  assert.equal(ensembleFinances(returned.stock, returned.sales, parent).receipts, 0);
  assert.deepEqual(returned.stock.find(item => item.id === 'LAMP').photos, lamp.photos);
  assert.throws(() => restore(returned, 'S1'), /deja/);
  const separate = restore(sold, 'S1', { separateAssembly: true });
  assert.equal(separate.stock.find(item => item.id === 'LAMP').assemblyParentId, undefined);
});

test('R11 vinde ansamblul complet sau o dotare a unei componente fără dublarea valorii', () => {
  const state = build();
  const child = sellEnsemble(state, request('A1', { partId: 'LAMP', unitPrice: 65,
    units: [{ id: 'LAMP/1', mode: 'accessory', components: ['ballast'] }] }), sellPart);
  const find = id => child.stock.find(item => item.id === id);
  assert.equal(availableComponents(find('LAMP')).length, 0);
  assert.equal(ensembleState(child.stock, find('FRONT')).incomplete, true);
  assert.equal(ensembleFinances(child.stock, child.sales, find('FRONT')).receipts, 65);
  const recovered = restore(child, 'A1');
  assert.equal(availableComponents(recovered.stock.find(item => item.id === 'LAMP'))[0].id, 'ballast');
  const sold = sellEnsemble(recovered, request('ALL', { unitPrice: 1000 }), sellPart);
  assert.equal(sold.stock.filter(item => isAssemblyStockAvailable(sold.stock, item)).length, 0);
  assert.equal(sold.sales[0].assemblyItems.length, 3);
  assert.equal(sold.sales[0].totalRon, 1000);
  const returned = restore(sold, 'ALL');
  assert.equal(ensembleDescendants(returned.stock, 'FRONT').length, 2);
});

test('R11 dezmembrarea duce piesele în De postat, iar publicarea păstrează identitatea și QR-ul rezervat', () => {
  const state = build();
  const disassembled = dismantleAssembly(state, 'FRONT');
  assert.equal(disassembled.sales.length, 0);
  assert.equal(disassembled.drafts.length, 2);
  assert.equal(disassembled.archivedParts[0].part.assemblyHistory.at(-1).type, 'Dezmembrare');
  const staged = disassembled.drafts.find(item => item.id === 'LAMP');
  const posted = putPart(disassembled, staged, { draftId: staged.id });
  assert.equal(posted.stock.find(item => item.id === 'LAMP').qrCode, 'LAMP');
  assert.equal(posted.drafts.length, 1);
  assert.throws(() => detachAssemblyPart(state, 'GRILLE', 'stock'), /QR/);
  assert.equal(detachAssemblyPart(state, 'LAMP', 'stock').stock.find(item => item.id === 'LAMP').assemblyParentId, undefined);
});

test('R11 găsește, vinde și returnează recursiv un accesoriu dintr-un mâner', () => {
  const part = { id: 'H', qrCode: 'H', partName: 'Mâner exterior', subcategory: 'maner', quantity: 1, bodywork: { id: 'maner',
    activeSlots: ['Față stânga'], components: [{ id: 'handle', name: 'Față stânga', slot: 'Față stânga', codes: ['H001'],
      components: [{ id: 'cylinder', name: 'Butuc cheie', codes: ['CYL-123'] }] }] } };
  const state = migrate({ stock: [part], sales: [], usedQr: [] });
  assert.ok(matchesPart(part, 'cyl123'));
  const sold = sellEnsemble(state, request('H1', { partId: 'H', units: [{ id: 'H/1', mode: 'accessory', components: ['cylinder'] }] }), sellPart);
  assert.deepEqual(availableComponents(sold.stock[0]).map(item => item.id), ['handle']);
  assert.deepEqual(availableComponents(restore(sold, 'H1').stock[0]).map(item => item.id), ['handle', 'cylinder']);
});

test('R11 oferta include un total verificabil și doar pozele selecției', () => {
  const listing = makeListing(root, null, [{ name: 'Far', offerPrice: '300 RON', offerCurrency: 'RON', photos: lamp.photos },
    { name: 'Grilă', photos: [] }]);
  assert.match(listing.message, /Total prețuri cunoscute: 300.00 RON/);
  assert.match(listing.message, /Piese fără preț: 1/);
  assert.doesNotMatch(listing.message, /500|Depozit/);
  assert.deepEqual(listing.photos, lamp.photos);
});

test('R11 păstrează cele unsprezece pictograme RGBA și contururile individuale', () => {
  const folder = new URL('../assets/assemblies/front/', import.meta.url);
  assert.equal(frontSlots.length, 11);
  assert.equal(readdirSync(folder).length, 22);
  for (const slot of frontSlots) {
    for (const suffix of ['', '_outline']) {
      const file = readFileSync(new URL(slot.id + suffix + '.png', folder));
      assert.equal(file[25], 6);
      assert.ok(file.readUInt32BE(16) > 200);
    }
  }
});

test('R11 separă fizic unitățile dintr-un stoc multiplu fără a reutiliza QR-ul lotului', () => {
  const state = baseline();
  state.stock[1].quantity = 2;
  const linked = applyAssemblyPlan(state, root.id, [
    { id: lamp.id, unitId: 'LAMP/1', slot: 'headlight_left' },
    { id: lamp.id, unitId: 'LAMP/2', slot: 'headlight_right' },
  ]);
  assert.equal(linked.stock.find(item => item.id === lamp.id).quantity, 0);
  assert.deepEqual(ensembleDescendants(linked.stock, root.id).map(item => [item.id, item.qrCode]), [
    ['LAMP/1', ''], ['LAMP/2', ''],
  ]);
  assert.equal(stockSummary(linked.stock).quantity, 1);
  assert.equal(linked.usedQr.filter(code => code === 'LAMP').length, 1);
});
