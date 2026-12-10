import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canonicalQr, sameQr } from '../domain/qr.js';
import { applyAssemblyPlan, dismantleAssembly, ensembleState, returnEnsemble, sellEnsemble } from '../domain/ensemble.js';
import { migrate, putPart, sellPart, stockSummary } from '../domain/inventory.js';
import { returnSale } from '../domain/history.js';
import { hayonSchema, hayonTypes } from '../config/hayon.js';
import { bodyworkEquipment } from '../domain/bodywork.js';
import { matchesPart } from '../partSearch.js';

test('R15 QR verifică limitele și unicitatea fără a rescrie codurile istorice', () => {
  for (const [source, expected] of [['KOW-1', 'KOW-1'], ['KOW-99999999', 'KOW-99999999'], ['kow-000001', 'KOW-1']]) {
    assert.equal(canonicalQr(source), expected);
  }
  for (const invalid of ['', 'KOW-', 'KOW-0', 'KOW-00000000', 'KOW-100000000', 'KOW-000000001', '12', 'KOW- 5', 'KOW--5', 'KOW-23a', 'KOW-2.2']) {
    assert.equal(canonicalQr(invalid), null, invalid);
  }
  const old = { id: 'old', qrCode: 'https://example.test/xY', quantity: 1 };
  const numeric = { id: 'n', qrCode: 'KOW-001', quantity: 1 };
  const state = migrate({ stock: [old, numeric], sales: [], usedQr: [] });
  assert.throws(() => putPart(state, { id: 'duplicate', qrCode: 'KOW-1' }), /QR/);
  assert.equal(putPart(state, { ...old, observations: 'Păstrat' }, { editId: old.id }).stock[0].qrCode, old.qrCode);
  assert.equal(state.stock[1].qrCode, 'KOW-001');
  assert.equal(sameQr(numeric.qrCode, 'KOW-1'), true);
  assert.equal(matchesPart(numeric, 'KOW-1'), true);
  assert.equal(sameQr(old.qrCode, 'https://example.test/xy'), false);
});

test('R15 listele aprobate, condiția geamurilor și cele șase PNG-uri locale', () => {
  assert.deepEqual(Object.values(hayonTypes).map(type => type.attributes.length), [6, 9, 9, 10, 6, 8]);
  assert.deepEqual(Object.values(hayonTypes).map(type => type.items?.length || type.slots.map(slot => slot.items.length)),
    [13, 19, [14, 9], [18, 10], 16, [17, 17]]);
  assert.ok(hayonTypes.fixa.items.includes('Lunetă'));
  assert.ok(hayonTypes.independenta.slots.every(slot => !slot.items.includes('Lunetă')));
  const items = hayonSchema('laterale', 'usa_stanga').groups[0].items;
  const components = items.map((item, index) => typeof item === 'string' ? { id: index, name: item } : { id: index, ...item });
  assert.equal(bodyworkEquipment({ components, fields: { Geamuri: 'Cu geamuri' } }).length, 17);
  assert.equal(bodyworkEquipment({ components, fields: { Geamuri: 'Fără geamuri' } }).length, 13);
  for (const name of ['portbagaj_sedan', 'hayon_luneta_fixa', 'hayon_luneta_independenta', 'hayon_divizat', 'hayon_fara_luneta', 'usi_spate_laterale']) {
    const png = readFileSync(new URL(`../assets/hayon/${name}.png`, import.meta.url));
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), 512);
    assert.equal(png.readUInt32BE(20), 512);
  }
});

for (const type of ['independenta', 'divizat', 'laterale']) {
  test(`R15 ${type}: vânzare selectivă și integrală, retur și dezmembrare cu aceleași identități`, () => {
    const parent = { id: 'KOW-150', qrCode: 'KOW-150', subcategory: 'portbagaj', hayonType: type, ensemble: true, quantity: 1, price: '500 RON', location: 'Depozit' };
    const plan = hayonTypes[type].slots.map((slot, index) => ({ slot: slot.id,
      part: { id: slot.id, partName: slot.name, subcategory: 'portbagaj', hayonType: type, hayonSlot: slot.id,
        qrCode: `KOW-15${index + 1}`, quantity: 1, price: '100 RON', photos: ['file:///component'], bodywork: {
          id: 'portbagaj', fields: { Geamuri: 'Cu geamuri' }, components: [{ id: 'ACC', name: slot.items[0], codes: ['COMP-123'] }],
        } } }));
    const baseline = applyAssemblyPlan(migrate({ stock: [parent], sales: [], usedQr: [] }), parent.id, plan);
    const child = baseline.stock[1];
    assert.equal(ensembleState(baseline.stock, parent).incomplete, false);
    assert.equal(stockSummary(baseline.stock).quantity, 1);
    assert.ok(matchesPart(child, 'COMP-123'));
    const request = { id: 'SELECT', partId: parent.id, quantity: 1, unitPrice: 100, customerName: 'Client test', customerPhone: '0711' };
    const sold = sellEnsemble(baseline, { ...request, assemblyIds: [child.id] }, sellPart);
    assert.equal(sold.sales.length, 1);
    assert.equal(sold.sales[0].totalRon, 100);
    assert.equal(ensembleState(sold.stock, parent).incomplete, true);
    const returned = returnEnsemble(sold, 'SELECT', { reason: 'Retur', destination: 'stock' }, returnSale);
    assert.deepEqual(returned.stock.find(item => item.id === child.id).photos, child.photos);
    assert.equal(ensembleState(returned.stock, parent).incomplete, false);
    const whole = sellEnsemble(returned, { ...request, id: 'WHOLE', unitPrice: 500 }, sellPart);
    assert.equal(whole.sales.length, 1);
    assert.equal(stockSummary(whole.stock).quantity, 0);
    const dismantled = dismantleAssembly(returned, parent.id);
    assert.deepEqual(dismantled.drafts.map(item => item.id).sort(), plan.map(entry => entry.part.id).sort());
  });
}

test('R15 luneta își vinde și reprimește accesoriul fără să consume ansamblul sau QR-ul', () => {
  const parent = { id: 'KOW-199', qrCode: 'KOW-199', partName: 'Hayon', subcategory: 'portbagaj', hayonType: 'independenta', ensemble: true, quantity: 1 };
  const window = { id: 'WINDOW', qrCode: 'KOW-0198', partName: 'Lunetă independentă', quantity: 1,
    subcategory: 'portbagaj', hayonType: 'independenta', hayonSlot: 'luneta', bodywork: { id: 'portbagaj', components: [
      { id: 'LOCK', name: 'Broască lunetă', codes: ['LOCKOEM'], photos: ['file:///broasca'] },
    ] } };
  const frame = { id: 'FRAME', qrCode: 'KOW-197', quantity: 1 };
  const prepared = applyAssemblyPlan(migrate({ stock: [parent], sales: [], usedQr: [] }), parent.id,
    [{ slot: 'hayon', part: frame }, { slot: 'luneta', part: window }]);
  const same = applyAssemblyPlan(prepared, parent.id, [{ id: window.id, slot: 'luneta', commercial: { qrCode: 'KOW-198' } }]);
  assert.equal(same.stock.find(item => item.id === window.id).qrCode, 'KOW-0198');
  const sold = sellEnsemble(same, { id: 'ACCESSORY', partId: window.id, quantity: 1, unitPrice: 75,
    customerName: 'Client test', customerPhone: '0711', units: [{ id: 'WINDOW/1', mode: 'accessory', components: ['LOCK'] }] }, sellPart);
  assert.equal(sold.sales[0].totalRon, 75);
  assert.equal(sold.stock.find(item => item.id === window.id).quantity, 1);
  assert.equal(matchesPart(sold.stock.find(item => item.id === window.id), 'LOCKOEM'), false);
  assert.equal(ensembleState(sold.stock, parent).incomplete, true);
  assert.throws(() => returnEnsemble(sold, 'ACCESSORY', { reason: 'Retur', destination: 'stock', newQr: 'KOW-0197' }, returnSale), /QR/);
  const returned = returnEnsemble(sold, 'ACCESSORY', { reason: 'Retur', destination: 'stock' }, returnSale);
  assert.equal(matchesPart(returned.stock.find(item => item.id === window.id), 'LOCKOEM'), true);
  assert.equal(ensembleState(returned.stock, parent).incomplete, false);
});
