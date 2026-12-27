import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAssemblyPlan, sellEnsemble } from '../domain/ensemble.js';
import { editEngineAnnex, synchronizeEngineAnnexes } from '../domain/engineAnnexes.js';
import { moveLocations } from '../domain/adminInventory.js';
import { putPart, sellPart } from '../domain/inventory.js';
import { makeListing } from '../domain/listing.js';
import { matchesStockFilters } from '../domain/inventoryFilters.js';
import { matchesPart } from '../partSearch.js';
import { engineSchema, engineSlots } from '../config/engineForms.js';

const root = {
  id: 'motor-23', category: 'motor', subcategory: 'motor_complet', ensemble: true, quantity: 1, partName: 'Motor complet',
  qrCode: 'KOW-2300', engineCode: 'BMR', compatibleEngineCodes: ['BKP', 'BKD'], year: '2006', compatibleYears: ['2005', '2008'],
  carMake: 'VW', carModel: 'Passat B6', power: '125 kW', displacementCc: '1968', fuelType: 'Diesel', km: '180000',
  compatibilities: [{ id: 'pair-a', make: 'Audi', model: 'A3', years: ['2005', '2008'] }],
  locationType: 'Depozit', location: 'Depozit · 12', shelf: '12', donorCarId: 'donor-23', price: '2500 RON', photos: ['motor.jpg'],
};
const injector = {
  id: 'injector-23', category: 'motor', subcategory: 'injector', quantity: 1, partName: 'Injector',
  qrCode: 'KOW-2301', oemCodes: ['OEM-I'], producerCodes: ['PR-I'], photos: ['injector.jpg'], price: '125 EUR',
};
const slot = 'anexa-injector';
const baseline = (...stock) => ({ stock, usedQr: stock.map(part => part.qrCode).filter(Boolean),
  drafts: [], sales: [], archivedSales: [], archivedParts: [], trash: [], returnAudit: [], returnedDefects: [] });

test('R23 moștenire recursivă și mutare atomică fără pierderea completărilor proprii', () => {
  const local = { ...injector, compatibleEngineCodes: ['BKP', 'EXTRA'], locationType: 'Afară', shelf: 'vechi' };
  const existing = baseline(root, local);
  const linked = applyAssemblyPlan(existing, root.id, [{ slot, id: injector.id }]);
  const child = linked.stock[1];
  assert.deepEqual(child.compatibleEngineCodes, ['BKP', 'BKD', 'EXTRA']);
  assert.deepEqual(child.compatibilities, root.compatibilities);
  assert.deepEqual(child.photos, injector.photos);
  assert.equal(child.shelf, '12');
  assert.equal(child.donorCarId, root.donorCarId);
  assert.equal(child.id, injector.id);
  const patched = editEngineAnnex(child, root, { compatibleEngineCodes: [...child.compatibleEngineCodes, 'OWN'] });
  const edited = { ...linked, stock: [{ ...root, compatibleEngineCodes: ['NEW'], power: '130 kW' }, { ...child, ...patched }] };
  const moved = moveLocations(edited, [root.id], { locationType: 'Altă zonă', locationDetails: 'X' });
  assert.deepEqual(moved.stock[1].compatibleEngineCodes, ['NEW', 'BKP', 'EXTRA', 'OWN']);
  assert.equal(moved.stock[1].power, '130 kW');
  assert.equal(moved.stock[1].locationType, 'Altă zonă');
  assert.equal(moved.stock[1].shelf, '');
  assert.equal(synchronizeEngineAnnexes(moved), moved);
  assert.throws(() => moveLocations(moved, [injector.id], { locationType: 'Afară' }), /motorul complet/);
});

test('R23 migrează date R22 și ciorna de după vânzarea motorului gol păstrează datele efective', () => {
  const block = { id: 'bloc-23', category: 'motor', subcategory: 'bloc_motor', assemblyParentId: root.id, assemblySlot: 'motor-bloc', quantity: 1 };
  const head = { id: 'chiulasa-23', category: 'motor', subcategory: 'chiulasa', assemblyParentId: root.id, assemblySlot: 'motor-chiulasa', quantity: 1 };
  const old = baseline(root, block, head, { ...injector, assemblyParentId: root.id, assemblySlot: slot });
  const migrated = synchronizeEngineAnnexes(old);
  assert.equal(migrated.stock[3].engineCode, 'BMR');
  const sold = sellEnsemble(migrated, { id: 'sale-23', partId: root.id, assemblyIds: [block.id, head.id], dismantleRemaining: true,
    quantity: 1, unitPrice: 2000, currency: 'RON', customerName: 'Test', customerPhone: '0700000000' }, sellPart);
  const draft = sold.drafts.find(row => row.id === injector.id);
  assert.equal(draft.reservedQr, injector.qrCode);
  assert.equal(draft.location, root.location);
  assert.equal(draft.price, injector.price);
  assert.equal(draft.km, root.km);
  assert.deepEqual(draft.compatibilities, root.compatibilities);
  assert.deepEqual(draft.photos, injector.photos);
  const published = putPart(sold, draft, { draftId: draft.id });
  assert.ok(published.stock.some(row => row.id === injector.id && row.qrCode === injector.qrCode));
  assert.equal(synchronizeEngineAnnexes(published), published);
});

test('R23 anii perechilor filtrează împreună cu marca și modelul, fără intervale inventate', () => {
  const part = { ...root, compatibilities: [...root.compatibilities, { id: 'pair-b', make: 'Skoda', model: 'Octavia', years: ['2007'] }] };
  assert.ok(matchesStockFilters(part, { make: 'Audi', model: 'A3', year: '2005' }));
  assert.ok(!matchesStockFilters(part, { make: 'Audi', model: 'A3', year: '2007' }));
  assert.ok(matchesStockFilters(part, { make: 'Skoda', model: 'Octavia', year: '2007' }));
  assert.ok(matchesPart(part, 'Audi A3 2008'));
  assert.ok(!matchesPart(part, 'Audi A3 2007'));
});

test('R23 mesajul integral include doar anexele disponibile, selecția păstrează datele și fotografiile proprii', () => {
  const available = applyAssemblyPlan(baseline(root), root.id, [{ slot, part: { ...injector, id: 'new-injector' } }]).stock[1];
  const sold = { ...available, id: 'sold', partName: 'Piesă vândută', quantity: 0 };
  const nested = { ...available, id: 'nested', partName: 'Dotare imbricată', assemblyParentId: available.id };
  const complete = { ...root, listingParts: [available, sold, nested] };
  const whole = makeListing(complete, null);
  assert.match(whole.message, /2500 RON/);
  assert.match(whole.message, /• Injector — OEM: OEM-I/);
  assert.doesNotMatch(whole.message, /125 EUR|PR-I|vândută|imbricată|Preț necompletat|KOW-2300|Depozit/);
  const one = makeListing(complete, null, [{ listingPart: available }]);
  assert.match(one.message, /Audi A3 \(2005, 2008\)/);
  assert.match(one.message, /BKP, BKD/);
  assert.match(one.message, /125 EUR/);
  assert.match(one.message, /PR-I/);
  assert.deepEqual(one.photos, ['injector.jpg']);
  assert.deepEqual(makeListing(complete, null, [], { includeGeneralPhotos: false }).photos, ['injector.jpg']);
});

test('R23 pompa păstrează schema istorică, iar catalogul independent păstrează piesele de admisie', () => {
  assert.deepEqual(engineSchema('pompa_injectie').groups[0].items, ['Regulator debit', 'Regulator presiune']);
  assert.deepEqual(engineSchema('pompa_injectie').historicalEquipment, ['Pompă']);
  for (const id of ['actuator_turbina', 'supapa_turbo', 'actuator_admisie', 'clapete_admisie', 'disa', 'intercooler_integrat']) {
    assert.equal(engineSchema(id).id, id);
    assert.ok(engineSlots(root).some(row => row.subcategory === id));
  }
});
