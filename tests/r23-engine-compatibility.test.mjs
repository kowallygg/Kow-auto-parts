import test from 'node:test';
import assert from 'node:assert/strict';
import { rememberEngineCompatibility, suggestedEngineCodes } from '../domain/engineCompatibilityMemory.js';
import { createInventory, snapshotKey } from '../storage/snapshot.js';
import { putPart } from '../domain/inventory.js';

const motor = (id, engineCode, compatibleEngineCodes) => ({
  id, qrCode: id, quantity: 1, category: 'motor', subcategory: 'motor_complet',
  engineCode, compatibleEngineCodes,
});
const initial = stock => ({ version: 1, stock, sales: [], usedQr: stock.map(row => row.qrCode),
  drafts: [], archivedSales: [], archivedParts: [], trash: [] });
function storageFor(value) {
  let payload = JSON.stringify(value);
  let fail = false;
  return {
    getItem: async key => key === snapshotKey ? payload : null,
    setItem: async (key, value) => {
      if (fail) { fail = false; throw new Error('IO'); }
      assert.equal(key, snapshotKey);
      payload = value;
    },
    failNext: () => { fail = true; },
    current: () => JSON.parse(payload),
  };
}
test('R23 memorare bidirecțională, inclusiv între codurile compatibile din aceeași listă', () => {
  const part = motor('KOW-11', ' bmr ', ['BKP', ' b k d ', 'BMR', 'Bkp', '', null]);
  const memory = rememberEngineCompatibility([], [part]);
  assert.deepEqual(suggestedEngineCodes(memory, 'BMR'), ['BKD', 'BKP']);
  assert.deepEqual(suggestedEngineCodes(memory, 'bkd'), ['BKP', 'BMR']);
  assert.deepEqual(suggestedEngineCodes(memory, 'bkp'), ['BKD', 'BMR']);
  assert.deepEqual(suggestedEngineCodes(memory, 'BMR', ['bkd']), ['BKP']);
  assert.deepEqual(suggestedEngineCodes(memory, 'BM'), []);
  assert.equal(rememberEngineCompatibility(memory, [part]), memory);
  assert.deepEqual(part.compatibleEngineCodes, ['BKP', ' b k d ', 'BMR', 'Bkp', '', null]);
});
test('R23 nu propagă tranzitiv compatibilități între liste diferite', () => {
  const memory = rememberEngineCompatibility([], [motor('KOW-1', 'A', ['B']), motor('KOW-2', 'B', ['C'])]);
  assert.deepEqual(suggestedEngineCodes(memory, 'A'), ['B']);
  assert.deepEqual(suggestedEngineCodes(memory, 'C'), ['B']);
  assert.deepEqual(suggestedEngineCodes(memory, 'B'), ['A', 'C']);
});
test('R23 migrează datele existente și istoricul, fără ciorne sau presupuneri', async () => {
  const data = initial([motor('KOW-1', 'BMR', ['BKP', 'BKD'])]);
  data.sales = [{ id: 'S1', originalPart: motor('KOW-2', 'CFFB', ['CFHC']) }];
  data.trash = [{ id: 'T1', part: motor('KOW-3', 'N47', ['B47']) }];
  data.drafts = [motor('draft', 'X', ['Y'])];
  const storage = storageFor(data);
  const loaded = await createInventory(storage).load();
  assert.deepEqual(suggestedEngineCodes(loaded.engineCompatibilityMemory, 'BMR'), ['BKD', 'BKP']);
  assert.deepEqual(suggestedEngineCodes(loaded.engineCompatibilityMemory, 'CFFB'), ['CFHC']);
  assert.deepEqual(suggestedEngineCodes(loaded.engineCompatibilityMemory, 'B47'), ['N47']);
  assert.deepEqual(suggestedEngineCodes(loaded.engineCompatibilityMemory, 'X'), []);
  assert.deepEqual(loaded.stock, data.stock);
  assert.deepEqual(storage.current().engineCompatibilityMemory, loaded.engineCompatibilityMemory);
});
test('R23 învață la salvare, nu la eșec sau la ciornă; păstrează memoria după ștergere și repornire', async () => {
  const storage = storageFor(initial([]));
  const service = createInventory(storage);
  await service.load();
  const part = motor('KOW-12', 'BMR', ['BKD', 'BKP']);
  storage.failNext();
  await assert.rejects(service.update(state => putPart(state, part)), /IO/);
  assert.deepEqual(storage.current().engineCompatibilityMemory, []);
  await service.update(state => putPart(state, part));
  await service.update(state => ({ ...state, stock: [], drafts: [motor('draft-2', 'A', ['Z'])] }));
  const again = await createInventory(storage).load();
  assert.deepEqual(suggestedEngineCodes(again.engineCompatibilityMemory, 'BKD'), ['BKP', 'BMR']);
  assert.deepEqual(suggestedEngineCodes(again.engineCompatibilityMemory, 'A'), []);
});
test('R23 restaurarea aduce memoria din backup, nu o amestecă pe cea anterioară', async () => {
  const storage = storageFor(initial([motor('KOW-2', 'A', ['B'])]));
  const service = createInventory(storage);
  await service.load();
  const memory = rememberEngineCompatibility([], [motor('KOW-3', 'BMR', ['BKD', 'BKP'])]);
  // The original motor has already left stock, but its memory is backed up.
  const backup = JSON.parse(JSON.stringify({ ...initial([]), engineCompatibilityMemory: memory }));
  const restored = await service.replace(backup, { prepare: async () => {}, finish: async () => {}, rollback: async () => {} });
  assert.deepEqual(suggestedEngineCodes(restored.engineCompatibilityMemory, 'BMR'), ['BKD', 'BKP']);
  assert.deepEqual(suggestedEngineCodes(restored.engineCompatibilityMemory, 'A'), []);
  assert.deepEqual(storage.current().engineCompatibilityMemory, memory);
});
