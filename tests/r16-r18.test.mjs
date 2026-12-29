import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, unzipSync } from 'fflate';
import { randomBytes } from 'node:crypto';
import { migrateYardInventory } from '../domain/partLocation.js';
import { reportFinance } from '../domain/reporting.js';
import { matchesStockFilters } from '../domain/inventoryFilters.js';
import { decodeBackup, encodeBackup, mapMedia, portablePhotos } from '../domain/portableBackup.js';
import { assignInventoryQr, moveLocations, qrAudit } from '../domain/adminInventory.js';
import { fieldsFor, validateCustomFields } from '../domain/formSchema.js';
import { previewStockImport, importStock } from '../domain/importStock.js';
import { inventoryCsv, parseCsv } from '../domain/csv.js';
import { inventoryWorkbook } from '../domain/xlsx.js';
import { createInventory, snapshotKey } from '../storage/snapshot.js';

const inventory = () => ({ version: 1, stock: [], drafts: [], sales: [], archivedSales: [],
  archivedParts: [], trash: [], usedQr: [], returnAudit: [], returnedDefects: [] });

test('R16 mută Curte în Afară idempotent, fără a schimba locațiile istorice de pe vânzări', () => {
  const part = { id: 'W', locationType: 'Curte', location: 'Curte - lângă poartă', assemblyParentId: 'ROOT' };
  const old = { ...inventory(), stock: [part], drafts: [part], sales: [{ id: 'sale', originalPart: part }] };
  const next = migrateYardInventory(old);
  assert.equal(next.stock[0].locationType, 'Afară');
  assert.match(next.stock[0].location, /lângă poartă/);
  assert.equal(next.stock[0].assemblyParentId, 'ROOT');
  assert.equal(next.drafts[0].locationDetails, 'lângă poartă');
  assert.equal(next.sales[0].originalPart.locationType, 'Curte');
  assert.equal(migrateYardInventory(next), next);
});

test('R17 filtre multi-select OR în grup, AND între grupuri', () => {
  const row = { carMake: 'BMW', carModel: 'E46', category: 'caroserie', price: '110 RON' };
  assert.equal(matchesStockFilters(row, { make: ['BMW', 'Audi'], model: ['E39', 'E46'], category: ['caroserie'], min: '100' }), true);
  assert.equal(matchesStockFilters(row, { make: ['BMW', 'Audi'], model: ['E39'], category: ['caroserie'], min: '100' }), false);
  assert.equal(matchesStockFilters(row, { make: ['BMW'], min: '120' }), false);
});

test('R17 încasări, investiții și cheltuieli separate, fără retururi sau încasări duplicate', () => {
  const sale = { id: 'S', currency: 'EUR', total: 40, totalRon: 200 };
  const result = reportFinance({
    sales: [sale, sale, { id: 'S2', total: 55, returnedAt: '2026-03-01' }, { id: 'S3', total: 1, currency: 'EUR' }],
    lots: [{ id: 'L', acquisitionRon: 80 }],
    donorCars: [{ id: 'C', lotId: 'L', acquisitionRon: 50 }],
    expenses: [{ id: 'E1', amountRon: 20, lotId: 'L', donorCarId: 'C' }, { id: 'E2', amountRon: 10, quantity: 20 }],
  });
  assert.equal(result.earnings.amount, 200);
  assert.equal(result.earnings.missing, 1);
  assert.equal(result.investment.amount, 150);
  assert.equal(result.overhead.amount, 10);
  assert.equal(result.result, 40);
});

test('R18 arhivă portabilă offline, checksum, parolă și referințe partajate', () => {
  const data = { inventory: { ...inventory(), stock: [
    { id: 'A', qrCode: 'file:///qr.jpg', photos: ['kow-photo:photos/1.png'] },
    { id: 'B', assemblyParentId: 'A', photos: ['kow-photo:photos/1.png'] },
  ] }, settings: { '@kow_catalog_model': [{ value: 'A4' }] } };
  const photos = { 'photos/1.png': Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10) };
  const bytes = encodeBackup(data, photos);
  assert.deepEqual(decodeBackup(bytes).data, data);
  const tampered = unzipSync(bytes);
  tampered['photos/1.png'][0] = 0;
  assert.throws(() => decodeBackup(zipSync(tampered, { level: 0 })), /Integritate/);
  const malicious = zipSync({ ...tampered, '../outside': Uint8Array.of(1) }, { level: 0 });
  assert.throws(() => decodeBackup(malicious), /căi/);
  assert.throws(() => decodeBackup(zipSync(Object.fromEntries(Object.entries(tampered).filter(([key]) => key !== 'photos/1.png')), { level: 0 })), /Manifest/);
  assert.throws(() => encodeBackup({ ...data, settings: { '@kow_pin': 'sensitive' } }, photos), /Setări incompatibile/);
  const protectedZip = encodeBackup(data, photos, { password: 'passphrase-test', salt: randomBytes(16), nonce: randomBytes(12) });
  assert.throws(() => decodeBackup(protectedZip, 'wrong-password'), /Parolă greșită/);
  assert.deepEqual(decodeBackup(protectedZip, 'passphrase-test').data, data);
  const before = { photos: ['file:///image.png'], qrCode: 'file:///label.png' };
  assert.deepEqual(portablePhotos(before), ['file:///image.png']);
  assert.deepEqual(mapMedia(before, () => ''), { photos: [], qrCode: before.qrCode });
});

test('R18 restaurare serializează actualizările și recuperează stocul dacă finalizarea eșuează', async () => {
  const before = { ...inventory(), stock: [{ id: 'ORIGINAL' }] };
  let saved = JSON.stringify(before);
  const storage = { getItem: async () => saved, setItem: async (key, value) => { if (key === snapshotKey) saved = value; } };
  const service = createInventory(storage);
  await service.load();
  let rolledBack = false;
  await assert.rejects(service.replace(inventory(), {
    prepare: async () => {},
    finish: async () => { throw new Error('test failure'); },
    rollback: async () => { rolledBack = true; },
  }), /test failure/);
  assert.equal(rolledBack, true);
  assert.equal(JSON.parse(saved).stock[0].id, 'ORIGINAL');
  const next = await service.inspect(state => state);
  assert.equal(next.stock[0].id, 'ORIGINAL');
  const write = service.update(state => ({ ...state, stock: [{ id: 'NEXT' }] }));
  assert.equal(await service.inspect(current => current.stock[0].id), 'NEXT');
  await write;
});

test('R18 mutare atomică, QR explicit și valori istorice în rubrici', () => {
  const base = { ...inventory(), stock: [{ id: 'A', quantity: 1 }, { id: 'B', quantity: 0, location: 'veche' }] };
  const moved = moveLocations(base, ['A'], { locationType: 'Afară', shelf: 'W' });
  assert.equal(moved.stock[0].shelf, 'W');
  assert.equal(moved.stock[1].location, 'veche');
  assert.throws(() => moveLocations(base, ['A', 'B'], { locationType: 'Afară' }), /Selecția/);
  const tagged = assignInventoryQr(moved, 'A', 'KOW-001');
  assert.equal(tagged.stock[0].id, 'A');
  assert.equal(tagged.stock[0].qrCode, 'KOW-1');
  assert.equal(qrAudit(tagged.stock).missing.length, 0);
  assert.throws(() => assignInventoryQr(tagged, 'A', 'ZERO'), /invalid/);
  const field = { id: 'custom', type: 'number', label: 'Lungime', category: 'caroserie', required: true };
  assert.match(validateCustomFields([field], { custom: 'x' }), /numeric/);
  assert.equal(validateCustomFields([field], { custom: '0' }), '');
  assert.deepEqual(fieldsFor([{ ...field, archived: true }], 'caroserie', 'capota'), []);
});

test('R18 CSV și Excel text sigur și import atomic fără suprascriere', () => {
  const data = [{ note: '=1+1', amount: 5 }];
  const csv = inventoryCsv(data, [['note'], ['amount']]);
  assert.deepEqual(parseCsv(csv), [['note', 'amount'], ["'=1+1", '5']]);
  const worksheet = new TextDecoder().decode(unzipSync(inventoryWorkbook(data, [['note'], ['amount']]))['xl/worksheets/sheet1.xml']);
  assert.match(worksheet, /inlineStr/);
  assert.doesNotMatch(worksheet, /<f>/);
  const preview = previewStockImport(inventory(), [['Test', 'KOW-001', '5 RON', 'Raft 2']], { partName: 0, qrCode: 1, price: 2, location: 3 }, 'caroserie');
  const next = importStock(inventory(), preview);
  assert.equal(next.stock[0].id, 'KOW-1');
  assert.throws(() => importStock(next, preview), /QR/);
});
