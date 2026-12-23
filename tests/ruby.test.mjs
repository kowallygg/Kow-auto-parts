import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { categoryRegistry, bodyworkSubcategories } from '../config/categories.js';
import { migrate, putPart, sellPart, unitsOf } from '../domain/inventory.js';
import { activeStock, allSales, archiveDue, editSale, expired, filteredSales, returnSale, revenueRon, salePart, actOnTrash, trashPart, migrateReturns, deleteReturnedDefect } from '../domain/history.js';
import { groupQuantity, pdcName, validatePdc } from '../domain/pdc.js';
import { makeListing } from '../domain/listing.js';
import { createInventory, snapshotKey } from '../storage/snapshot.js';

const date = '2026-10-28T15:00:00.000Z';
const now = '2026-12-03T22:00:00.000Z';
const photo = 'file:///documents/a.jpg';
const pdc = { id: 'sensor', name: pdcName, codes: ['221-A'], positions: [1, 2], photos: [photo] };
const stock = { id: 'barcode', qrCode: 'barcode', partName: 'Bară față', category: 'caroserie', subcategory: 'bara_fata', currency: 'RON',
  lotId: 'original', donorCarId: 'donor', price: '100 RON', quantity: 2, photos: [photo], baraFata: { components: [pdc] } };
const fixture = () => migrate({ stock: [stock], sales: [], usedQr: [] });
const saleOf = (state, mode = 'complete') => sellPart(state, { id: 'sale', partId: stock.id, quantity: 1, unitPrice: 75, date,
  units: [{ id: unitsOf(stock)[0].id, mode }], customerName: 'Client', customerPhone: '070000000' });
const returnInput = destination => ({ destination, reason: 'Nepotrivire', explanation: 'Descriere retur' });

test('PDC calculează cantitatea din poziții și validează suprapunerea, limitele și grupurile fără poziții', () => {
  assert.equal(groupQuantity({ ...pdc, quantity: 8 }), 2);
  assert.equal(validatePdc([pdc, { ...pdc, positions: [], quantity: '2' }], 4), '');
  assert.match(validatePdc([pdc, { ...pdc, positions: [2] }], 4), /unice/);
  assert.match(validatePdc([{ ...pdc, positions: [5] }], 4), /intervalul/);
  assert.match(validatePdc([pdc, { ...pdc, positions: [], quantity: 3 }], 4), /numărul/);
  assert.equal(saleOf(fixture(), 'bare').drafts[0].quantity, 2);
});

test('arhivarea după 30 zile păstrează originalul și recuperarea lotului; corecția lasă audit', () => {
  const sold = saleOf(fixture());
  assert.equal(expired(date, Date.parse(now)), true);
  const archived = archiveDue(sold, Date.parse(now));
  assert.equal(archived.sales.length, 0);
  assert.equal(archived.archivedSales.length, 1);
  assert.deepEqual(salePart(archived.archivedSales[0]).photos, [photo]);
  assert.equal(allSales(archived).reduce((sum, item) => sum + revenueRon(item), 0), 75);
  const corrected = editSale(archived, 'sale', { reason: 'Preț corect', customerName: 'Client nou', customerPhone: '0711', date, unitPrice: 71 });
  assert.equal(revenueRon(corrected.archivedSales[0]), 71);
  assert.equal(corrected.archivedSales[0].audit[0].before.unitPrice, 75);
  assert.strictEqual(archiveDue(corrected, Date.parse(now)), corrected);
  assert.strictEqual(sellPart(corrected, { id: 'sale', partId: stock.id }), corrected);
});

test('returul în stoc reface unitatea exactă, lotul și QR original și inversează venitul o singură dată', () => {
  const sold = saleOf(fixture());
  const restored = returnSale(sold, 'sale', returnInput('stock'), now);
  assert.equal(restored.stock[0].quantity, 2);
  assert.equal(restored.stock[0].qrCode, stock.qrCode);
  assert.equal(restored.stock[0].lotId, stock.lotId);
  assert.equal(revenueRon(restored.returnAudit[0]), 0);
  assert.equal(restored.returnAudit[0].audit[0].reversedRon, 75);
  assert.throws(() => returnSale(restored, 'sale', returnInput('stock')), /deja/);
});

test('returul după vânzare goală păstrează accesoriile în ciorne; returul defect intră direct în arhivă', () => {
  const sold = saleOf(fixture(), 'bare');
  const returned = returnSale(sold, 'sale', returnInput('stock'), now);
  assert.equal(returned.drafts.length, 1);
  assert.equal(returned.stock[0].units.find(unit => unit.id === unitsOf(stock)[0].id).components.length, 0);
  const defect = returnSale(archiveDue(sold, Date.parse(now)), 'sale', returnInput('defect'), now);
  assert.equal(defect.stock[0].quantity, 1);
  assert.equal(defect.returnedDefects[0].kind, 'defect');
  assert.equal(revenueRon(defect.returnAudit[0]), 0);
});

test('retipează QR la retur dacă locul original este ocupat; republicarea lasă finanțele intacte', () => {
  const sold = saleOf(fixture());
  sold.stock = [{ ...stock, id: 'other', quantity: 1 }];
  assert.throws(() => returnSale(sold, 'sale', returnInput('stock'), now), /QR/);
  const returned = returnSale(sold, 'sale', { ...returnInput('stock'), newQr: 'new-retur' }, now);
  assert.equal(returned.stock.length, 2);
  assert.equal(returned.stock[0].qrCode, 'new-retur');
  const part = salePart(sold.sales[0], sold.stock);
  const republished = putPart(sold, { ...part, id: 'republished', qrCode: 'republished', lotId: 'new-lot' });
  assert.deepEqual(republished.sales, sold.sales);
  assert.equal(revenueRon(republished.sales[0]), 75);
});

test('coșul expiră fără ștergere, recuperarea și arhivarea păstrează fotografiile și QR-ul', () => {
  const thrown = trashPart(fixture(), stock.id, date);
  assert.equal(thrown.stock.length, 0);
  assert.equal(expired(thrown.trash[0].date, Date.parse(now)), true);
  const [item] = thrown.trash;
  assert.equal(actOnTrash(thrown, item.id, 'recover').stock[0].qrCode, stock.qrCode);
  assert.deepEqual(actOnTrash(thrown, item.id, 'archive').archivedParts[0].part.photos, [photo]);
  assert.deepEqual(actOnTrash(thrown, item.id, 'delete').usedQr, [stock.qrCode]);
});

test('filtrele lucrează cronologic și cu fotografii, coduri și categorii istorice', () => {
  const older = saleOf(fixture()).sales[0];
  const newer = { ...older, id: 'new-sale', date: now };
  const items = [newer, older];
  const when = new Date(now);
  assert.deepEqual(filteredSales(items, { period: 'all', query: '221a', category: 'caroserie', subcategory: 'bara_fata' }, [], when).map(item => item.id), ['sale', 'new-sale']);
  assert.deepEqual(filteredSales(items, { period: 'today' }, [], when).map(item => item.id), ['new-sale']);
  assert.deepEqual(filteredSales(items, { period: 'range', from: '2026-10-01', to: '2026-10-30' }, [], when).map(item => item.id), ['sale']);
  assert.equal(activeStock({ quantity: 0 }), false);
  assert.equal(activeStock({}), true);
});

test('starea SQLite veche primește colecții noi și eșecul returului nu inversează încasarea', async () => {
  const sold = saleOf(fixture());
  const { archivedSales, archivedParts, trash, ...old } = sold;
  const data = new Map([[snapshotKey, JSON.stringify(old)]]);
  let fail = false;
  const adapter = { getItem: async key => data.get(key), setItem: async (key, value) => {
    if (fail) { fail = false; throw new Error('IO'); }
    data.set(key, value);
  } };
  const store = createInventory(adapter);
  assert.deepEqual((await store.load()).trash, []);
  fail = true;
  await assert.rejects(store.update(state => returnSale(state, 'sale', returnInput('defect'), now)), /IO/);
  assert.equal(revenueRon(JSON.parse(data.get(snapshotKey)).sales[0]), 75);
  await store.update(state => returnSale(state, 'sale', returnInput('defect'), now));
  const reopened = await createInventory(adapter).load();
  assert.equal(revenueRon(reopened.returnAudit[0]), 0);
  assert.equal(reopened.returnedDefects.length, 1);
});

test('WhatsApp include linii goale și numai fotografiile alese pentru accesoriile selectate', () => {
  const chosen = [pdc, { name: 'Proiector', codes: ['LIGHT'], photos: ['file:///light.jpg'] }];
  const listing = makeListing({ ...stock, location: 'Secret', quantity: 9, photos: ['file:///whole.jpg'] }, { brand: 'BMW' }, chosen);
  assert.match(listing.message, /221-A\n\nProiector/);
  assert.doesNotMatch(listing.message, /Secret|9 buc/);
  assert.deepEqual(listing.photos, [photo, 'file:///light.jpg']);
});

test('toate cheile grafice predefinite folosesc WebP local cu dimensiune sub 30 KB', () => {
  const registry = readFileSync(new URL('../config/partAssets.js', import.meta.url), 'utf8');
  const menus = ['add', 'scan', 'stock', 'drafts', 'cars', 'lots', 'sales', 'archive', 'settings'].map(key => `menu-${key}`);
  const keys = [...categoryRegistry, ...bodyworkSubcategories].map(item => item.id).concat(menus);
  assert.equal(new Set(keys).size, 41);
  for (const id of keys) {
    const key = id === 'trim' ? 'ornament' : id;
    assert.ok(registry.includes(`require('../assets/ruby/${key}.webp')`));
    const file = new URL(`../assets/ruby/${key}.webp`, import.meta.url);
    assert.ok(statSync(file).size < 30_000);
    assert.equal(readFileSync(file).subarray(8, 12).toString(), 'WEBP');
  }
});

test('migrarea retururilor istorice mută doar defectele și ascunde tranzacțiile vechi fără să inverseze încasările din nou', () => {
  const sold = saleOf(fixture());
  const entry = { ...sold.sales[0], returnedAt: now, returnReason: 'Vechi', returnDestination: 'defect' };
  const old = { ...sold, sales: [entry], archivedParts: [{ id: 'legacy', kind: 'defect', part: stock, date: now }] };
  const next = migrateReturns(old);
  assert.equal(next.sales.length, 0);
  assert.deepEqual(next.returnAudit, [entry]);
  assert.equal(next.returnedDefects.length, 1);
  assert.equal(next.archivedParts.length, 0);
  assert.strictEqual(migrateReturns(next), next);
  assert.equal(deleteReturnedDefect(next, 'legacy').returnAudit.length, 1);
});

test('retururile succesive păstrează motivul, QR-ul opțional și auditul fiecărei operații', () => {
  const sold = saleOf(fixture());
  const next = returnSale(sold, 'sale', { reason: 'Primul motiv', destination: 'stock' }, now);
  const second = sellPart(next, { id: 'second', partId: stock.id, quantity: 1, unitPrice: 40 });
  const returned = returnSale(second, 'second', { reason: 'Al doilea motiv', destination: 'stock', newQr: 'new-tag' }, now);
  assert.equal(allSales(returned).length, 0);
  assert.equal(returned.returnAudit.length, 2);
  assert.deepEqual(returned.stock[0].returns.map(item => item.reason), ['Primul motiv', 'Al doilea motiv']);
  assert.equal(returned.stock[0].qrCode, 'new-tag');
  assert.equal(returned.stock[0].lotId, stock.lotId);
});

test('defectele se pot republica cu QR nou și istoricul rămâne identic', async () => {
  const { asNewStock } = await import('../domain/inventory.js');
  const sold = saleOf(fixture());
  const returned = returnSale(sold, 'sale', returnInput('defect'), now);
  const old = returned.returnedDefects[0].part;
  const newPart = asNewStock(old);
  assert.equal(newPart.condition, 'Stare bună');
  assert.equal(newPart.returns, undefined);
  assert.equal(newPart.dateAdded, '');
  assert.deepEqual(newPart.photos, old.photos);
  assert.throws(() => putPart(returned, { ...newPart, qrCode: old.qrCode }), /QR/);
  const updated = putPart(returned, { ...newPart, id: 'republished-defect', qrCode: 'republished-defect', quantity: 3 });
  assert.equal(unitsOf(updated.stock[0]).length, 3);
  assert.deepEqual(updated.returnAudit, returned.returnAudit);
  assert.deepEqual(updated.returnedDefects, returned.returnedDefects);
  assert.equal(allSales(updated).length, 0);
});

test('clientul se caută după cifrele telefonului și se deduplică după pereche', async () => {
  const { customerSuggestions } = await import('../domain/customers.js');
  const sales = [
    { customerName: 'Ion Popescu', customerPhone: '0722 111 111' },
    { customerName: 'Ion Popescu', customerPhone: '0722 222 222' },
    { customerName: 'ION POPESCU', customerPhone: '0722111111' },
  ];
  assert.equal(customerSuggestions(sales, 'ion', 'name').length, 2);
  assert.deepEqual(customerSuggestions(sales, '222222', 'phone'), [{ name: 'Ion Popescu', phone: '0722 222 222' }]);
});

test('migrarea modelelor folosește doar perechi reale și codurile golite sunt eliminate fără pierderea dotărilor', async () => {
  const { modelsFor, vehiclesFrom } = await import('../domain/vehicles.js');
  const { cleanCodes } = await import('../domain/formValues.js');
  const pairs = vehiclesFrom([
    { brand: 'BMW', model: 'E34' }, { carModel: 'Fără marcă' }, { carMake: 'bmw', carModel: 'e34' },
    { baraFata: { carMake: 'Audi', carModel: 'A4', compatibilities: [{ make: 'VW', model: 'Passat' }] } },
  ]);
  assert.equal(modelsFor(pairs, 'BMW').length, 1);
  assert.deepEqual(modelsFor(pairs, 'Audi'), ['A4']);
  assert.deepEqual(modelsFor(pairs, 'VW'), ['Passat']);
  assert.deepEqual(modelsFor(pairs, ''), []);
  const bumper = { oemCodes: ['', ' A ', '   '], producerCodes: ['', 'P'], components: [{ codes: ['C', ' '], details: 'Istoric' }] };
  assert.deepEqual(cleanCodes(bumper), { oemCodes: ['A'], producerCodes: ['P'], components: [{ codes: ['C'], details: 'Istoric' }] });
  assert.equal(bumper.oemCodes.length, 3);
});

test('selectorul de ani păstrează intervalul aprobat și separă anii neconsecutivi', async () => {
  const { compatibleYearsOf, yearLabel, yearOptions } = await import('../domain/years.js');
  assert.equal(yearOptions.length, 31);
  assert.equal(yearOptions[0], '2030');
  assert.equal(yearOptions.at(-1), '2000');
  assert.deepEqual(compatibleYearsOf({ compatibleFrom: '2000', compatibleTo: '2002' }), ['2000', '2001', '2002']);
  assert.deepEqual(compatibleYearsOf({ compatibleFrom: '2000', compatibleTo: '2002', compatibleYears: [] }), []);
  assert.equal(yearLabel(['2014', '2010', '2011']), '2010–2011, 2014');
});
