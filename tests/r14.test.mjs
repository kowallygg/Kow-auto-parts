import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freeOppositeSlot, pairedComponent } from '../domain/assemblyPairs.js';
import { applyAssemblyPlan, ensembleFinances, ensembleState } from '../domain/ensemble.js';
import { frontSlots } from '../config/frontAssembly.js';
import { migrate } from '../domain/inventory.js';
import { compactPartLocation } from '../domain/partLocation.js';

test('R14 găsește doar poziții opuse reale, din ambele direcții, și exclude sloturile ocupate', () => {
  for (const [left, right] of [['headlight_left', 'headlight_right'], ['fender_left', 'fender_right'], ['wheel_liner_left', 'wheel_liner_right']]) {
    const find = id => frontSlots.find(slot => slot.id === id);
    assert.equal(freeOppositeSlot(find(left), frontSlots, []).id, right);
    assert.equal(freeOppositeSlot(find(right), frontSlots, []).id, left);
    assert.equal(freeOppositeSlot(find(left), frontSlots, [{ assemblySlot: right, quantity: 1 }]), undefined);
    assert.equal(freeOppositeSlot(find(left), frontSlots, [{ assemblySlot: right, quantity: 0 }]).id, right);
    assert.equal(freeOppositeSlot(find(left), [find(left)], []), undefined);
  }
  for (const subcategory of ['stopuri', 'oglinzi', 'usa']) {
    const group = ['Stânga față', 'Dreapta față', 'Stânga spate', 'Dreapta spate'].map((position, id) => ({ id, position, subcategory }));
    assert.equal(freeOppositeSlot(group[0], group, []).id, 1);
    assert.equal(freeOppositeSlot(group[3], group, []).id, 2);
    assert.equal(freeOppositeSlot(group[2], [group[1], group[2]], []), undefined);
  }
});

test('R14 copiază mecanica și dotările, fără date individuale și fără identități comune', () => {
  const part = {
    id: 'SOURCE', position: 'Stânga', carMake: 'BMW', carModel: 'E34', year: '2005', compatibleYears: ['2004', '2005'],
    compatibilities: [{ make: 'BMW', model: 'E34' }], qrCode: 'QR-1', oemCode: 'OEM', producerCodes: ['P1'],
    photos: ['file:///source'], price: '150 GBP', location: 'Raft 2', condition: 'Mic defect', defectDetails: 'Fisură',
    assemblyCost: 500, assemblyHistory: [{ id: 'EVENT' }],
    bodywork: { id: 'faruri', flags: { Facelift: true, 'Sticlă spartă': true },
      fields: { 'Producător far': 'HELLA', 'Tip far': 'Halogen', 'Alte defecte': 'secret' },
      components: [{ id: 'MODULE', name: 'Balast', codes: ['C1'], photos: ['file:///module'],
        components: [{ id: 'BULB', name: 'Bec', producerCodes: ['C2'] }] }] },
  };
  let id = 0;
  const copy = pairedComponent(part, frontSlots.find(slot => slot.id === 'headlight_right'), ['Sticlă spartă'], () => 'NEW-' + ++id);
  assert.equal(copy.partName, 'Far dreapta');
  assert.equal(copy.position, 'Dreapta');
  assert.equal(copy.condition, 'Mic defect');
  assert.deepEqual(copy.bodywork.fields, { 'Producător far': 'HELLA', 'Tip far': 'Halogen' });
  assert.deepEqual(copy.bodywork.flags, { Facelift: true });
  assert.notEqual(copy.bodywork.components[0].id, 'MODULE');
  assert.notEqual(copy.bodywork.components[0].components[0].id, 'BULB');
  for (const key of ['qrCode', 'oemCode', 'producerCodes', 'photos', 'price', 'location', 'defectDetails', 'assemblyCost', 'assemblyHistory']) {
    assert.equal(Object.hasOwn(copy, key), false, key);
  }
  assert.equal(copy.bodywork.components[0].codes, undefined);
  assert.equal(copy.bodywork.components[0].components[0].producerCodes, undefined);
  copy.compatibilities[0].model = 'edit';
  assert.equal(part.compatibilities[0].model, 'E34');
});

test('R14 starea folosește sloturile necesare, iar GBP și încasările rămân separate', () => {
  const root = { id: 'ROOT', ensemble: true, subcategory: 'fata_completa', quantity: 1, price: '300 GBP', assemblyCost: 100 };
  const stock = [root, ...frontSlots.map((slot, index) => ({ id: slot.id, assemblyParentId: root.id,
    assemblySlot: slot.id, quantity: 1, price: index === 0 ? '45 GBP' : '5 RON' }))];
  assert.equal(ensembleState(stock, root).incomplete, false);
  assert.equal(ensembleState(stock.slice(0, 6), root).incomplete, true);
  assert.equal(ensembleState([root, { ...stock[1], quantity: 0 }, ...stock.slice(2)], root).incomplete, true);
  const updated = applyAssemblyPlan(migrate({ stock, sales: [], usedQr: [] }), root.id, [{ id: stock[1].id, slot: stock[1].assemblySlot, commercial: { price: '46' } }]);
  assert.equal(updated.stock[1].price, '46 GBP');
  const values = ensembleFinances(updated.stock, [{ partId: root.id, total: 15, currency: 'EUR' }, { partId: root.id, totalRon: 80, total: 20, currency: 'GBP' }], root);
  assert.deepEqual(values.receiptTotals, { RON: 80, EUR: 15 });
  assert.deepEqual(values.totals, { GBP: 46, RON: 50 });
  assert.equal(values.margin, null);
  assert.equal(values.recovery, null);
  assert.equal(compactPartLocation({ locationType: 'Afară', shelf: 'W', column: 'D', level: 'D' }), 'Afară · W / D / D');
});
