import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyworkDetails, bodyworkEquipment, editableBodywork } from '../domain/bodywork.js';
import { allPartPhotos, asNewStock, availableComponents, migrate, putPart, sellPart, unitsOf } from '../domain/inventory.js';
import { archiveDue, returnSale, allSales, revenueRon } from '../domain/history.js';
import { makeListing } from '../domain/listing.js';
import { matchesPart, getPartSearchMatches } from '../partSearch.js';

const flag = 'Lunetă cu deschidere separată';
const photo = 'file:///document/window.jpg';
const window = { id: 'win', group: 'Balamale lunetă', name: 'Balamale lunetă', codes: ['LN-778'], photos: [photo], when: { flag } };
const modulePart = { id: 'mod', group: 'Modul iluminare număr / deschidere hayon', name: 'Modul iluminare număr / deschidere hayon',
  codes: ['MOD-123', 'ALIAS'], photos: ['file:///document/module.jpg'], attributes: { 'Cameră marșarier': true } };
const part = {
  id: 'P1', qrCode: 'P1', partName: 'Hayon', category: 'caroserie', subcategory: 'portbagaj', quantity: 1, price: '200 RON', lotId: 'LOT',
  bodywork: { id: 'portbagaj', schemaVersion: 1, fields: { Material: 'Aluminiu' }, flags: { [flag]: false, Facelift: true, 'Non-facelift': true },
    components: [window, modulePart], years: ['2017', '2018'], compatibilities: [{ make: 'Audi', model: 'A4' }] },
};
const stock = () => migrate({ stock: [structuredClone(part)], sales: [], usedQr: [] });
const sale = (state, mode, ids = []) => sellPart(state, { id: 'sale', partId: 'P1', quantity: 1, unitPrice: 75,
  customerName: 'Client', customerPhone: '0711', units: [{ id: unitsOf(state.stock[0])[0].id, mode, components: ids }] });
const returnInput = { reason: 'Retur test', destination: 'stock' };

test('dotările condiționale rămân salvate, dar dispar din căutare, fotografii și oferta WhatsApp', () => {
  const hidden = stock().stock[0];
  assert.deepEqual(bodyworkEquipment(hidden.bodywork), [modulePart]);
  assert.equal(matchesPart(hidden, 'LN778'), false);
  assert.equal(matchesPart(hidden, 'Aluminiu'), true);
  assert.equal(matchesPart(hidden, 'Facelift'), true);
  assert.equal(matchesPart(hidden, 'Audi A4'), true);
  assert.deepEqual(allPartPhotos(hidden), modulePart.photos);
  assert.match(makeListing(hidden).message, /MOD-123, ALIAS.*Cameră marșarier/);
  assert.doesNotMatch(makeListing(hidden).message, /LN-778/);
  const reopened = JSON.parse(JSON.stringify(hidden));
  reopened.bodywork.flags[flag] = true;
  assert.equal(getPartSearchMatches(reopened, 'LN778')[0].component, window.name);
  assert.deepEqual(makeListing(reopened, null, [window]).photos, [photo]);
  assert.equal(reopened.bodywork.components[0].codes[0], 'LN-778');
});

test('vânzările complete, goale și selective păstrează inventarul și atributele accesoriilor în ciorne', () => {
  const state = stock();
  const complete = sale(state, 'complete');
  assert.equal(complete.stock[0].quantity, 0);
  assert.deepEqual(complete.sales[0].units[0].components, [modulePart]);
  assert.equal(complete.drafts.length, 0);
  const bare = sale(state, 'bare');
  assert.equal(bare.drafts.length, 1);
  assert.deepEqual(bare.drafts[0].accessoryAttributes, modulePart.attributes);
  assert.deepEqual(bare.drafts[0].photos, modulePart.photos);
  assert.deepEqual(bare.drafts[0].compatibility.years, ['2017', '2018']);
  assert.equal(bare.drafts[0].bodywork, null);
  const published = putPart(bare, { ...bare.drafts[0], id: 'NEW', qrCode: 'NEW' }, { draftId: bare.drafts[0].id });
  assert.match(makeListing(published.stock[0]).message, /Cameră marșarier/);
  const enabled = stock();
  enabled.stock[0].bodywork.flags[flag] = true;
  const partial = sale(enabled, 'partial', ['win']);
  assert.deepEqual(partial.sales[0].units[0].components, [window]);
  assert.equal(partial.drafts[0].partName, modulePart.name);
  const returned = returnSale(partial, 'sale', returnInput);
  assert.equal(returned.stock[0].quantity, 1);
  assert.deepEqual(availableComponents(returned.stock[0]), [window]);
  assert.deepEqual(editableBodywork(returned.stock[0]).components, [window]);
  assert.equal(returned.drafts.length, 1);
});

test('vânzarea individuală scoate doar exemplarul și returul nu dublează cantitatea ansamblului', () => {
  const state = stock();
  const sold = sale(state, 'accessory', ['mod']);
  assert.equal(sold.stock[0].quantity, 1);
  assert.deepEqual(availableComponents(sold.stock[0]), []);
  assert.equal(sold.drafts.length, 0);
  assert.equal(sold.sales[0].partName, modulePart.name);
  assert.deepEqual(sold.sales[0].originalPart.photos, modulePart.photos);
  assert.equal(revenueRon(sold.sales[0]), 75);
  const returned = returnSale(sold, 'sale', returnInput);
  assert.equal(returned.stock[0].quantity, 1);
  assert.deepEqual(availableComponents(returned.stock[0]), [modulePart]);
  assert.equal(allSales(returned).length, 0);
  assert.throws(() => returnSale(returned, 'sale', returnInput), /deja/);
  const separate = returnSale(sold, 'sale', { ...returnInput, newQr: 'NEXT' });
  assert.equal(separate.stock[0].qrCode, 'NEXT');
  assert.deepEqual(separate.stock[0].accessoryAttributes, modulePart.attributes);
  assert.equal(separate.stock.find(item => item.id === 'P1').quantity, 1);
});

test('retururile și arhivarea păstrează formularele speciale și istoricul original', () => {
  const sold = sale(stock(), 'bare');
  const pending = { ...sold, sales: [{ ...sold.sales[0], date: '2021-01-02T00:00:00Z' }] };
  const archived = archiveDue(pending, Date.parse('2026-01-01T00:00:00Z'));
  assert.equal(archived.archivedSales[0].originalPart.bodywork.fields.Material, 'Aluminiu');
  const back = returnSale(archived, 'sale', { ...returnInput, destination: 'defect' });
  const reborn = asNewStock(back.returnedDefects[0].part);
  assert.equal(reborn.bodywork.fields.Material, 'Aluminiu');
  assert.deepEqual(bodyworkEquipment(reborn.bodywork), []);
  assert.equal(reborn.bodywork.components[0].id, window.id);
});

test('atributele cu condiții multiple sunt vizibile doar pentru tipurile aprobate', () => {
  const bodywork = { fields: { 'Tip geam': 'Lunetă' }, flags: { Antenă: true, HUD: true }, flagConditions: {
    Antenă: { field: 'Tip geam', values: ['Parbriz', 'Lunetă'] }, HUD: { field: 'Tip geam', value: 'Parbriz' },
  } };
  assert.deepEqual(bodyworkDetails(bodywork), [['Tip geam', 'Lunetă'], ['Antenă', 'Da']]);
});

test('un accesoriu condițional returnat cât secțiunea este dezactivată rămâne ascuns până la reactivare', () => {
  const initial = stock();
  initial.stock[0].bodywork.flags[flag] = true;
  const sold = sale(initial, 'accessory', ['win']);
  sold.stock[0].bodywork.flags[flag] = false;
  const returned = returnSale(sold, 'sale', returnInput);
  const parent = returned.stock[0];
  assert.ok(parent.bodywork.components.some(item => item.id === 'win'));
  assert.ok(parent.units[0].components.some(item => item.id === 'win'));
  assert.equal(availableComponents(parent).some(item => item.id === 'win'), false);
  assert.throws(() => sellPart(returned, { id: 'later', partId: 'P1', quantity: 1, unitPrice: 10,
    units: [{ id: parent.units[0].id, mode: 'accessory', components: ['win'] }] }), /accesoriile/);
  parent.bodywork.flags[flag] = true;
  assert.equal(availableComponents(parent).some(item => item.id === 'win'), true);
});

test('R9 actualizează statusul pe unitate și reface alegerea manuală după retururile accesoriilor', async () => {
  const { assemblyStatusLabels } = await import('../domain/assembly.js');
  const state = stock();
  const part = state.stock[0];
  part.quantity = 2;
  part.bodywork.flags[flag] = true;
  part.bodywork.state = 'Incompletă';
  const sellAccessory = (input, id, component) => sellPart(input, {
    id, partId: part.id, unitPrice: 10, quantity: 1,
    units: [{ id: `${part.id}/1`, mode: 'accessory', components: [component] }],
  });
  const first = sellAccessory(state, 'r9-first', 'win');
  assert.deepEqual(assemblyStatusLabels(first.stock[0]), ['Incompletă']);
  const second = sellAccessory(first, 'r9-last', 'mod');
  assert.deepEqual(assemblyStatusLabels(second.stock[0]), ['Goală', 'Incompletă']);
  assert.ok(matchesPart(second.stock[0], 'goala'));
  assert.ok(!matchesPart(second.stock[0], 'completa'));
  assert.equal(second.stock[0].quantity, 2);
  assert.equal(second.drafts.length, 0);
  const once = returnSale(second, 'r9-last', returnInput);
  const twice = returnSale(once, 'r9-first', returnInput);
  assert.deepEqual(assemblyStatusLabels(twice.stock[0]), ['Incompletă']);
  assert.equal(twice.stock[0].bodywork.state, 'Incompletă');
  assert.deepEqual(availableComponents(twice.stock[0]).map(item => item.id).sort(), ['mod', 'mod', 'win', 'win']);
  assert.throws(() => returnSale(twice, 'r9-first', returnInput), /deja/);
});

test('R9 păstrează Bară față completă fără bife și permite vânzarea și returul accesoriului', async () => {
  const { assemblyStatusLabels } = await import('../domain/assembly.js');
  const state = stock();
  const part = { id: 'B', qrCode: 'B', category: 'caroserie', subcategory: 'bara_fata', quantity: 1,
    baraFata: { type: 'completa', components: [] } };
  assert.deepEqual(assemblyStatusLabels(part), ['Completă']);
  assert.deepEqual(assemblyStatusLabels({ id: 'G', subcategory: 'geamuri', bodywork: { id: 'geamuri', flags: { 'Geam dublu': true } } }), []);
  part.baraFata.components = [modulePart];
  state.stock = [part];
  const sold = sellPart(state, { id: 'r9-bumper', partId: 'B', unitPrice: 5, quantity: 1,
    units: [{ id: 'B/1', mode: 'accessory', components: ['mod'] }] });
  assert.equal(sold.stock[0].quantity, 1);
  assert.deepEqual(assemblyStatusLabels(sold.stock[0]), ['Goală']);
  assert.deepEqual(assemblyStatusLabels(sold.sales[0].originalPart), []);
  const returned = returnSale(sold, 'r9-bumper', returnInput);
  assert.deepEqual(assemblyStatusLabels(returned.stock[0]), ['Completă']);
  assert.deepEqual(availableComponents(returned.stock[0]), [modulePart]);
  const all = sellPart(returned, { id: 'r9-all', partId: 'B', quantity: 1, unitPrice: 10 });
  assert.equal(all.stock[0].quantity, 0);
});

test('R9 păstrează baza returnată ca Goală când accesoriile au rămas în De postat', async () => {
  const { assemblyStatusLabels } = await import('../domain/assembly.js');
  const state = stock();
  state.stock[0].bodywork.flags[flag] = true;
  const sold = sale(state, 'bare');
  const restored = returnSale(sold, 'sale', returnInput);
  assert.deepEqual(assemblyStatusLabels(restored.stock[0]), ['Goală']);
  assert.equal(restored.drafts.length, 2);
  assert.deepEqual(restored.drafts.flatMap(assemblyStatusLabels), []);
});

test('R10 păstrează modelul difuzorului, codurile și fotografiile în vânzare, retur și De postat', () => {
  const speaker = { id: 'bose', name: 'Difuzor normal', speakerModel: 'Bose FR', codes: ['BOX-FR23'], photos: [photo] };
  const door = { id: 'DOOR', qrCode: 'DOOR', category: 'caroserie', subcategory: 'usa', partName: 'Ușă',
    position: ['Stânga față', 'Dreapta spate'], quantity: 1, bodywork: { id: 'usa', components: [speaker] } };
  const state = migrate({ stock: [door], sales: [], usedQr: [] });
  const start = (id, mode, components) => sellPart(state, { id, partId: 'DOOR', quantity: 1, unitPrice: 42,
    units: [{ id: 'DOOR/1', mode, components }] });
  const match = getPartSearchMatches(door, 'fr').find(item => item.label === 'Marcă / model difuzor');
  assert.deepEqual(match.ranges, [[5, 7]]);
  assert.equal(match.component, 'Difuzor normal');
  assert.ok(matchesPart(door, 'dreapta spate'));
  const sold = start('AUDIO', 'accessory', ['bose']);
  assert.equal(sold.sales[0].originalPart.speakerModel, 'Bose FR');
  assert.deepEqual(sold.sales[0].originalPart.oemCodes, speaker.codes);
  assert.deepEqual(sold.sales[0].originalPart.photos, speaker.photos);
  assert.equal(sold.sales[0].originalPart.position, '');
  assert.equal(sold.stock[0].quantity, 1);
  assert.ok(!matchesPart(sold.stock[0], 'bose'));
  const returned = returnSale(sold, 'AUDIO', returnInput);
  assert.equal(availableComponents(returned.stock[0])[0].speakerModel, 'Bose FR');
  const draft = start('BASE-AUDIO', 'bare').drafts[0];
  assert.equal(draft.speakerModel, 'Bose FR');
  assert.deepEqual(draft.photos, speaker.photos);
  assert.ok(matchesPart(draft, 'boxfr23'));
});
