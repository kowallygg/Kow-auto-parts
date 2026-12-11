import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAssemblyPlan, ensembleFinances, sellEnsemble, returnEnsemble, dismantleAssembly } from '../domain/ensemble.js';
import { migrate, sellPart } from '../domain/inventory.js';
import { comparableDifference, priceTotals } from '../domain/priceTotals.js';
import { assemblyLocation, formatPartLocation } from '../domain/partLocation.js';
import { makeListing } from '../domain/listing.js';
import { filteredSales, filteredSalesTotals, returnSale } from '../domain/history.js';
import { matchesStockFilters } from '../domain/inventoryFilters.js';
import { frontSlots } from '../config/frontAssembly.js';

const root = { id: 'FRONT', sku: 'FRONT', qrCode: 'FRONT', ensemble: true, quantity: 1, price: '300 RON' };
const hood = { id: 'HOOD', qrCode: 'HOOD', quantity: 1, price: '100 RON', location: 'Raft vechi', photos: ['file:///capota', 'file:///comuna'] };
const lamp = { id: 'LAMP', qrCode: '', quantity: 1, photos: ['file:///far', 'file:///comuna'] };

test('R13 actualizează o singură entitate și validează toate QR-urile într-o tranzacție reversibilă', () => {
  const state = migrate({ stock: [root, hood], sales: [], usedQr: [] });
  const next = applyAssemblyPlan(state, root.id, [{ id: hood.id, slot: 'hood' },
    { part: lamp, slot: 'headlight_left', commercial: { price: '200', currency: 'RON', qrCode: 'KOW-313', location: 'Raft 2' } }]);
  assert.equal(next.stock.length, 3);
  assert.equal(next.stock.find(item => item.id === hood.id).location, 'Raft vechi');
  assert.equal(next.stock.find(item => item.id === hood.id).qrCode, 'HOOD');
  assert.deepEqual(ensembleFinances(next.stock, [], root).totals, { RON: 300 });
  const location = formatPartLocation({ locationType: 'Depozit', shelf: '2', column: 'B', level: '1' });
  assert.equal(assemblyLocation(root, [hood, { location }]), 'Locații multiple');
  assert.equal(assemblyLocation(root, [{ location }, { location }]), location);
  assert.equal(assemblyLocation(root, [hood, {}]), 'Locații multiple');
  assert.throws(() => applyAssemblyPlan(next, root.id, [{ id: lamp.id, slot: 'headlight_left', commercial: { qrCode: root.qrCode } }]), /QR/);
  const updated = applyAssemblyPlan(next, root.id, [{ id: hood.id, slot: 'hood', commercial: { location, price: '130' } }]);
  assert.equal(updated.stock.find(item => item.id === hood.id).location, location);
  assert.equal(updated.stock.find(item => item.id === lamp.id).location, 'Raft 2');
  const sold = sellEnsemble(updated, { id: 'S', partId: root.id, assemblyIds: [lamp.id], quantity: 1, unitPrice: 200 }, sellPart);
  assert.deepEqual(ensembleFinances(sold.stock, sold.sales, root).totals, { RON: 130 });
  assert.equal(sold.stock.find(item => item.id === root.id).price, '300 RON');
  const returned = returnEnsemble(sold, 'S', { destination: 'stock', reason: 'Retur' }, returnSale);
  assert.deepEqual(returned.stock.find(item => item.id === lamp.id).photos, lamp.photos);
  assert.deepEqual(dismantleAssembly(returned, root.id).drafts.find(item => item.id === lamp.id).photos, lamp.photos);
});

test('R13 compară numai prețurile comparabile și păstrează zero distinct de necompletat', () => {
  const totals = priceTotals([{ price: '150 RON' }, { price: '0', currency: 'RON' }]);
  for (const [price, difference] of [[100, -50], [150, 0], [200, 50]]) {
    assert.equal(comparableDifference({ price, currency: 'RON' }, totals), difference);
  }
  assert.deepEqual(priceTotals([{ price: '1.234,50 RON' }, { price: '25 EUR' }, { price: '' }]),
    { totals: { RON: 1234.5, EUR: 25 }, missing: 1, count: 2 });
  assert.equal(comparableDifference(root, priceTotals([{ price: '100 RON' }, { price: '50 EUR' }])), null);
});

test('R13 WhatsApp nu include fotografii generale sau nebifate în selecție și elimină duplicatele', () => {
  const components = [
    { id: 'cap', name: 'Capotă', offerPrice: '100', offerCurrency: 'RON', photos: hood.photos },
    { id: 'far', name: 'Far disponibil', offerPrice: '50', offerCurrency: 'EUR', photos: lamp.photos },
    { id: 'gr', name: 'Grilă', offerPrice: '', photos: ['file:///comuna'] },
    { id: 'tr', name: 'Trager', offerPrice: '', photos: [] },
  ];
  const part = { ...root, partName: 'Față completă', location: 'SECRET', photos: ['file:///generala'], bodywork: { components } };
  const partial = makeListing(part, null, [components[0], components[2]]);
  assert.deepEqual(partial.photos, hood.photos);
  assert.doesNotMatch(partial.message, /Far disponibil|SECRET|300 RON/);
  assert.deepEqual(makeListing(part, null, [components[3]]).photos, []);
  const whole = makeListing(part, null, [], { includeGeneralPhotos: false });
  assert.doesNotMatch(whole.photos.join(' '), /generala/);
  assert.match(whole.message, /300 RON/);
  assert.ok(makeListing(part, null).photos.includes('file:///generala'));
});

test('R13 filtrează stocul și vânzările combinat, fără dublarea tranzacțiilor și fără conversii implicite', () => {
  const data = { category: 'caroserie', subcategory: 'faruri', carMake: 'BMW', carModel: 'E34', lotId: 'LOT', year: '2001',
    compatibleYears: ['2003'], price: '300 RON', bodywork: { flags: { Facelift: true } }, oemCodes: ['AB-12'] };
  assert.ok(matchesStockFilters(data, { category: 'caroserie', subcategory: 'faruri', make: 'bmw', year: '2003', facelift: 'Facelift', min: '100' }));
  assert.ok(!matchesStockFilters(data, { subcategory: 'usa' }));
  assert.ok(!matchesStockFilters(data, { priceCurrency: 'EUR', min: '100' }));
  const base = { quantity: 1, customerName: 'Ana Test', customerPhone: '0712 34', originalPart: data };
  const sales = [
    { ...base, id: 'one', date: local(2026, 11, 8), total: 330, currency: 'RON', assemblyItems: [data, data] },
    { ...base, id: 'two', date: local(2026, 10, 8), total: 100, currency: 'EUR' },
    { ...base, id: 'three', date: local(2025, 11, 8), total: 20, currency: 'EUR', exchangeRate: 5 },
  ];
  const now = new Date(2026, 11, 9);
  assert.deepEqual(filteredSales(sales, { period: 'yesterday', make: 'BMW', oem: 'ab12', phone: '12 34', lotId: 'LOT' }, [], now).map(sale => sale.id), ['one']);
  assert.deepEqual(filteredSales(sales, { period: 'lastMonth' }, [], now).map(sale => sale.id), ['two']);
  assert.deepEqual(filteredSales(sales, { period: 'lastYear' }, [], now).map(sale => sale.id), ['three']);
  assert.deepEqual(filteredSalesTotals([...sales, sales[0]]), { quantity: 3, totals: { RON: 430, EUR: 100 } });
});
function local(year, month, day) { return new Date(year, month, day, 12).toISOString(); }

test('R13 orientarea din fața mașinii păstrează identitățile exacte ale celor șase poziții', () => {
  for (const key of ['fender', 'headlight', 'wheel_liner']) {
    assert.equal(frontSlots.find(slot => slot.id === key + '_right').x, 0);
    assert.ok(frontSlots.find(slot => slot.id === key + '_left').x > 50);
    assert.equal(frontSlots.find(slot => slot.id === key + '_left').position, 'Stânga');
  }
});
