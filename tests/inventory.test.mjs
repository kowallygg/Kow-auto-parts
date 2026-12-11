import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate, normalizeQr, componentsOf, unitsOf, sellPart, putPart, validQr } from '../domain/inventory.js';
import { makeListing } from '../domain/listing.js';
import { findSuggestions } from '../domain/catalog.js';
import { getPartSearchMatches, codeEntries, matchesPart } from '../partSearch.js';
import { createInventory, snapshotKey } from '../storage/snapshot.js';
import { bumperGroups } from '../config/bumper.js';

const shared = 'file:///document/kow-photos/abc.jpg';
const qr = 'https://example.test/Parts/aB?q=xY';
const part = {
  id: qr, qrCode: qr, partName: 'Bară față', category: 'caroserie', subcategory: 'bara_fata',
  lotId: 'LOT', donorCarId: 'CAR', quantity: 2, price: '100 RON', photos: [shared, 'file:///other.jpg'],
  defectDetails: 'Zgâriată', location: 'Raft 2',
  baraFata: {
    sensorsEnabled: true, sensorCount: '2', sensorCodes: ['P1', 'P2'],
    washers: { left: { enabled: true, code: 'W1', photos: [shared] }, right: { enabled: true, code: 'W2', photos: [shared] } },
    fogLights: { left: { enabled: true, code: 'F1' } }, grilles: [{ codes: ['KKK'] }],
    extraFeatures: [{ name: 'Dotare veche', value: 'Detalii', codes: ['E1'] }],
    compatibleFrom: '2000', compatibleTo: '2010',
  },
};
const fixture = () => migrate({ stock: [part], sales: [{ qrCode: 'SOLD' }], usedQr: ['DELETED'], lastPart: null });
const sale = (units, extra = {}) => ({ id: 'sale-1', partId: qr, quantity: units.length, unitPrice: 75.5, units, ...extra });

test('migrarea păstrează datele vechi și identificatorii tuturor dotărilor', () => {
  const snapshot = fixture();
  const data = snapshot.stock[0].baraFata;
  assert.equal(data.compatibleFrom, '2000');
  assert.deepEqual(data.washers, part.baraFata.washers);
  assert.deepEqual(componentsOf(snapshot.stock[0]).flatMap(item => item.codes), ['P1', 'P2', 'W1', 'W2', 'F1', 'KKK', 'E1']);
  assert.deepEqual(migrate(snapshot), snapshot);
  assert.notEqual(data.components[2].id, data.components[3].id);
});

test('QR arbitrar și URL păstrează octeții; registrul refuză stocul, vânzările și istoricul', () => {
  assert.equal(normalizeQr(' ' + qr + ' '), ' ' + qr + ' ');
  assert.equal(validQr('   '), false);
  for (const duplicate of [qr, 'sold', 'DELETED']) assert.throws(() => putPart(fixture(), { ...part, qrCode: duplicate }));
  assert.equal(putPart(fixture(), { ...part, id: 'case', qrCode: qr.toLowerCase() }).stock[0].qrCode, qr.toLowerCase());
});

test('căutarea codurilor are denumiri românești și se păstrează codul cu denumiri diferite', () => {
  assert.deepEqual(getPartSearchMatches(part, 'kkk'), [{ value: 'KKK', label: 'Cod componentă', component: 'Grila nr. 1', ranges: [[0, 3]], labelRanges: [] }]);
  assert.equal(matchesPart(part, 'Zgâriată'), false);
  const items = codeEntries([part, { ...part, partName: 'Altă piesă' }, part]);
  const suggestions = findSuggestions(items, 'kk');
  assert.equal(suggestions.length, 2);
  assert.equal(suggestions[0].label, 'Bară față · Grila nr. 1');
  assert.equal(findSuggestions([{ value: 'Șkoda' }], 'kod')[0].value, 'Șkoda');
});

test('vânzarea completă scade o unitate și înregistrează prețul efectiv o singură dată', () => {
  const initial = fixture();
  const [, second] = unitsOf(initial.stock[0]);
  const request = sale([{ id: second.id, mode: 'complete' }]);
  const sold = sellPart(initial, request);
  assert.equal(sold.stock[0].quantity, 1);
  assert.equal(sold.drafts.length, 0);
  assert.equal(sold.sales[0].originalUnitPrice, 100);
  assert.equal(sold.sales[0].total, 75.5);
  assert.equal(sold.sales[0].totalRon, 75.5);
  assert.strictEqual(sellPart(sold, request), sold);
});

test('vânzarea în valută păstrează moneda și calculează încasarea RON cu cursul efectiv', () => {
  const initial = fixture();
  initial.stock[0] = { ...initial.stock[0], price: '100 EUR', currency: 'EUR' };
  const [first] = unitsOf(initial.stock[0]);
  const request = sale([{ id: first.id, mode: 'complete' }], { exchangeRate: 4.95 });
  assert.equal(sellPart(initial, request).sales[0].totalRon, 373.73);
  assert.throws(() => sellPart(initial, { ...request, exchangeRate: 0 }));
});

test('modurile gol și parțial aleg exact unitățile, păstrează proveniența și folosesc referințe foto comune', () => {
  const initial = fixture();
  const [first, second] = unitsOf(initial.stock[0]);
  const request = sale([{ id: second.id, mode: 'bare' }, { id: first.id, mode: 'partial', components: ['pdc-0'] }]);
  const sold = sellPart(initial, request);
  assert.equal(sold.stock[0].quantity, 0);
  assert.equal(sold.sales[0].total, 151);
  assert.equal(sold.drafts.length, 13);
  assert.deepEqual(sold.sales[0].units.map(unit => unit.components.length), [0, 1]);
  const draft = sold.drafts.find(item => item.oemCode === 'W1');
  assert.deepEqual(draft.photos, [shared]);
  assert.equal(draft.parentQr, qr);
  assert.equal(draft.lotId, 'LOT');
  assert.equal(draft.donorCarId, 'CAR');
  assert.equal(draft.location, 'Raft 2');
  assert.equal(draft.defectDetails, 'Zgâriată');
  assert.deepEqual(draft.compatibility, { from: '2000', to: '2010' });
  assert.throws(() => sellPart(initial, sale([{ id: first.id, mode: 'partial', components: ['absent'] }])));
  assert.throws(() => sellPart(sold, { ...request, id: 'another' }));
});

test('toate dotările standard pot fi căutate și scoase ca draft individual', () => {
  const initial = fixture();
  const names = bumperGroups.flatMap(([, items]) => items);
  assert.equal(names.length, 53);
  assert.equal(new Set(names).size, names.length);
  const components = names.map((name, index) => ({ id: String(index), group: name, name, codes: [`a-${index}-b`], photos: [shared] }));
  initial.stock[0] = { ...part, baraFata: { components }, quantity: 1 };
  components.forEach((item, index) => assert.equal(getPartSearchMatches(initial.stock[0], `a-${index}-b`)[0].component, item.name));
  const [unit] = unitsOf(initial.stock[0]);
  assert.equal(sellPart(initial, sale([{ id: unit.id, mode: 'bare' }])).drafts.length, names.length);
});

test('publicarea ciornei cere QR nou și nu publică a doua oară', () => {
  const initial = fixture();
  const [first] = unitsOf(initial.stock[0]);
  const sold = sellPart(initial, sale([{ id: first.id, mode: 'bare' }]));
  const [draft] = sold.drafts;
  assert.throws(() => putPart(sold, draft, { draftId: draft.id }));
  assert.throws(() => putPart(sold, { ...draft, qrCode: qr }, { draftId: draft.id }));
  const ready = { ...draft, id: 'new-tag', qrCode: 'new-tag' };
  const published = putPart(sold, ready, { draftId: draft.id });
  assert.equal(published.drafts.length, sold.drafts.length - 1);
  assert.equal(published.stock[0].parentQr, qr);
  assert.throws(() => putPart(published, ready, { draftId: draft.id }));
});

test('previzualizarea de partajare deduplică fotografiile și exclude locația și cantitatea', () => {
  const components = componentsOf(part).filter(item => item.photos.length);
  const layout = makeListing(part, { brand: 'BMW', model: 'E46' }, components);
  assert.deepEqual(layout.photos, [shared]);
  assert.match(layout.message, /BMW E46/);
  assert.match(layout.message, /W1/);
  assert.doesNotMatch(layout.message, /Raft 2|buc/);
  assert.deepEqual(makeListing(part).photos, part.photos);
});

test('scrierea eșuată și repornirea păstrează inventarul și evită tranzacțiile duplicate', async () => {
  const data = new Map([['@kow_stock_parts', JSON.stringify([part])]]);
  let fail = false;
  const adapter = {
    getItem: async key => data.get(key),
    setItem: async (key, value) => {
      if (fail) { fail = false; throw new Error('IO'); }
      data.set(key, value);
    },
  };
  const store = createInventory(adapter);
  const first = await store.load();
  const [unit] = unitsOf(first.stock[0]);
  const request = sale([{ id: unit.id, mode: 'bare' }]);
  fail = true;
  await assert.rejects(store.update(state => sellPart(state, request)), /IO/);
  assert.equal(JSON.parse(data.get(snapshotKey)).stock[0].quantity, 2);
  const [saved, retried] = await Promise.all([store.update(state => sellPart(state, request)), store.update(state => sellPart(state, request))]);
  assert.equal(saved, retried);
  const restarted = await createInventory(adapter).load();
  assert.equal(restarted.stock[0].quantity, 1);
  assert.equal(restarted.drafts.length, 7);
  assert.equal(restarted.sales.length, 1);
  assert.equal(JSON.parse(data.get('@kow_stock_parts'))[0].quantity, 2);
});

test('datele vechi corupte nu sunt suprascrise la migrare', async () => {
  const adapter = { getItem: async key => key === '@kow_stock_parts' ? '{}' : null, setItem: async () => assert.fail('Unexpected write') };
  await assert.rejects(createInventory(adapter).load(), /Date istorice invalide/);
});
