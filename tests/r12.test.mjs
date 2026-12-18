import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compatibilityPositions, linkHandlePositions, matchesPosition } from '../domain/positionCompatibility.js';
import { individualHandleParts, migrate, putHandleParts, sellPart, availableComponents } from '../domain/inventory.js';
import { returnSale } from '../domain/history.js';
import { matchesPart } from '../partSearch.js';

const positions = ['Stânga față', 'Dreapta față', 'Stânga spate', 'Dreapta spate'];
const inventory = () => migrate({ stock: [], sales: [], usedQr: [] });

test('R12 copiază detaliile și pozele, păstrând identitățile și compatibilitatea reciprocă', () => {
  const handles = [{ id: 'front', slot: positions[0], codes: ['OEM'], producerCodes: ['P1'], photos: ['file://shared'],
    components: [{ id: 'inner', name: 'Butuc cheie', codes: ['C1'] }], flags: { Cromat: true } },
  { id: 'rear', slot: positions[2], qrCode: 'REAR', history: ['old'] }];
  const [front, rear] = linkHandlePositions(handles, 'front', positions[2], true, () => 'copy');
  assert.deepEqual(front.positionCompatibility, [positions[0], positions[2]]);
  assert.deepEqual(rear.positionCompatibility, [positions[2], positions[0]]);
  assert.equal(rear.id, 'rear');
  assert.equal(rear.qrCode, 'REAR');
  assert.deepEqual(rear.history, ['old']);
  assert.deepEqual(rear.codes, ['OEM']);
  assert.deepEqual(rear.producerCodes, ['P1']);
  assert.deepEqual(rear.flags, { Cromat: true });
  assert.deepEqual(rear.photos, ['file://shared']);
  assert.equal(rear.components[0].id, 'copy');
  rear.codes[0] = 'EDIT';
  assert.equal(front.codes[0], 'OEM');
  assert.equal(linkHandlePositions(handles, 'front', positions[1], true, () => 'copy').length, 2);
});

test('R12 1, 2 și 4 mânere salvează doar pozițiile fizice, cu QR distinct și tranzacție sigură', () => {
  for (const count of [1, 2, 4]) {
    const handles = positions.slice(0, count).map((slot, index) => ({
      slot, codes: [`OEM${index}`], positionCompatibility: positions,
    }));
    const register = Object.fromEntries(positions.map((position, index) => [position, `QR${index}`]));
    const listings = individualHandleParts({ id: 'QR0', partName: 'Mâner', subcategory: 'maner', lotId: 'LOT', price: '125 RON' }, handles, register);
    const before = inventory();
    const after = putHandleParts(before, listings, {});
    assert.equal(after.stock.length, count);
    assert.ok(after.stock.every(item => item.quantity === 1 && item.lotId === 'LOT'));
    assert.equal(new Set(after.stock.map(item => item.qrCode)).size, count);
    assert.ok(after.stock.every(item => matchesPosition(item, positions[2]) && matchesPart(item, 'stanga spate')));
    assert.throws(() => putHandleParts(after, listings, {}), /QR/);
    assert.equal(before.stock.length, 0);
    const sold = sellPart(after, { id: 'S', partId: 'QR0', quantity: 1, unitPrice: 125 });
    assert.equal(sold.stock.filter(item => item.quantity > 0 && matchesPart(item, 'stanga spate')).length, count - 1);
    const returned = returnSale(sold, 'S', { destination: 'stock', reason: 'Retur' });
    assert.deepEqual(returned.stock.find(item => item.id === 'QR0').positionCompatibility, positions);
  }
  const state = inventory();
  assert.throws(() => putHandleParts(state, [
    { id: 'VALID', qrCode: 'VALID', position: positions[0] },
    { id: 'INVALID', qrCode: '', position: positions[1] },
  ], {}), /QR/);
  assert.deepEqual(state.stock, []);
});

test('R12 păstrează compatibilitatea individuală a broaștei la vânzare, retur și De postat', () => {
  const lock = { id: 'lock', name: 'Broască ușă', flags: { 'Soft Close': true },
    codes: ['LOCK'], position: 'Stânga față', positionCompatibility: compatibilityPositions(positions[0], [positions[2]]) };
  const state = migrate({ stock: [{ id: 'U', qrCode: 'U', quantity: 1, subcategory: 'usa',
    bodywork: { id: 'usa', components: [lock] } }], sales: [], usedQr: [] });
  assert.ok(matchesPart(state.stock[0], 'stanga spate'));
  const sold = sellPart(state, { id: 'S', partId: 'U', quantity: 1, unitPrice: 42, units: [
    { id: 'U/1', mode: 'accessory', components: ['lock'] },
  ] });
  assert.deepEqual(sold.sales[0].originalPart.positionCompatibility, [positions[0], positions[2]]);
  assert.equal(sold.sales[0].originalPart.accessoryAttributes['Soft Close'], true);
  assert.ok(!matchesPart(sold.stock[0], 'stanga spate'));
  assert.deepEqual(availableComponents(returnSale(sold, 'S', { destination: 'stock', reason: 'Retur' }).stock[0])[0], lock);
  const draft = sellPart(state, { id: 'S2', partId: 'U', quantity: 1, unitPrice: 42, units: [{ id: 'U/1', mode: 'bare' }] }).drafts[0];
  assert.deepEqual(draft.positionCompatibility, [positions[0], positions[2]]);
});
