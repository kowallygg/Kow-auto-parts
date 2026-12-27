import { completeEngineOwner, editEngineAnnex, projectEngineAnnex, synchronizeEngineAnnexes } from './engineAnnexes.js';
import { engineSourceFields } from './engineIdentification.js';
import { engineSlots, engineRoots } from '../config/engineForms.js';
import { assertEngineSale } from './engineSales.js';
import { hayonTypes } from '../config/hayon.js';
import { canonicalQr, sameQr } from './qr.js';
import { frontSlots } from '../config/frontAssembly.js';
import { saleAmount } from './history.js';
import { comparableDifference, priceTotals, readPrice } from './priceTotals.js';
import { identity, inventoryQrTaken, unitsOf, validQr } from './inventory.js';

export const ensembleChildren = (stock, id, onlyAvailable = true) => stock.filter(item =>
  !!id && item.assemblyParentId === id && (!onlyAvailable || Number(item.quantity ?? 1) > 0));

export function ensembleDescendants(stock, id, onlyAvailable = true) {
  const seen = new Set([id]);
  const result = [];
  const visit = parent => {
    for (const child of ensembleChildren(stock, parent, onlyAvailable)) {
      if (seen.has(child.id)) continue;
      seen.add(child.id);
      result.push(child);
      visit(child.id);
    }
  };
  visit(id);
  return result;
}

export function isAssemblyStockAvailable(stock, part) {
  const seen = new Set([part.id]);
  let parentId = part.assemblyParentId;
  while (parentId) {
    if (seen.has(parentId)) return false;
    seen.add(parentId);
    const parent = stock.find(item => item.id === parentId);
    if (!available(parent)) return false;
    parentId = parent.assemblyParentId;
  }
  return available(part);
}

const available = item => !!item && Number(item.quantity ?? 1) > 0;
const event = (type, child, date = new Date().toISOString()) => ({ id: identity(), type, partId: child?.id, partName: child?.partName, slot: child?.assemblySlot, date });
const record = (part, entry) => ({ ...part, assemblyHistory: [...(part.assemblyHistory || []), entry] });
const sourceKeys = ['lotId', 'lotName', 'donorCarId', 'donorCarName', 'vin'];
const locationKeys = ['location', 'locationType', 'shelf', 'column', 'level', 'locationDetails', 'locationCarId'];
export function inheritAssemblyValues(child, parent) {
  const keys = [
    ...(child.category === 'motor' && parent.category === 'motor' ? engineSourceFields.filter(key => child[key] == null || child[key] === '') : []),
    ...(sourceKeys.some(key => child[key]) ? [] : sourceKeys),
    ...(locationKeys.some(key => child[key]) ? [] : locationKeys),
  ];
  return { ...child, ...Object.fromEntries(keys.filter(key => parent[key]).map(key => [key, parent[key]])) };
}

export function linkAssemblyPart(state, parentId, childId, slot) {
  const parent = state.stock.find(item => item.id === parentId);
  const child = state.stock.find(item => item.id === childId);
  const inlineBatch = parent?.category === 'motor' && child?.category === 'motor' && child.inlineBatch &&
    !child.qrCode && !child.ensemble && slot?.startsWith('anexa-');
  if (!available(parent) || !available(child) || !String(slot || '').trim() || parentId === childId ||
    (!inlineBatch && Number(child.quantity ?? 1) !== 1) || Number(parent.quantity ?? 1) !== 1 ||
    child.assemblyParentId && child.assemblyParentId !== parentId ||
    ensembleDescendants(state.stock, childId, false).some(item => item.id === parentId)) {
    throw new Error('Alege o piesă fizică disponibilă, fără alt ansamblu sau legătură circulară.');
  }
  const occupied = ensembleChildren(state.stock, parentId).find(item => item.assemblySlot === slot && item.id !== childId);
  if (occupied) throw new Error('Poziția este ocupată. Detașează mai întâi piesa existentă.');
  if (child.assemblyParentId === parentId && child.assemblySlot === slot) return state;
  const linked = { ...child, assemblyParentId: parentId, assemblySlot: slot };
  const owner = completeEngineOwner(state.stock, linked);
  return synchronizeEngineAnnexes({ ...state, stock: state.stock.map(item => item.id === childId
    ? owner ? projectEngineAnnex(linked, owner) : { ...inheritAssemblyValues(item, parent), assemblyParentId: parentId, assemblySlot: slot }
    : item.id === parentId ? record({ ...item, ensemble: true }, event(child.assemblyParentId ? 'Mutare poziție' : 'Asociere', child)) : item) });
}

export function individualStockUnit(part, unitId) {
  const unit = (part.units || unitsOf(part)).find(item => item.id === unitId);
  if (!unit) throw new Error('Unitatea fizică nu mai este disponibilă.');
  return { ...part, id: unit.id, qrCode: '', quantity: 1, units: [unit], physicalId: unit.id };
}

export function applyAssemblyPlan(state, parentId, plan) {
  const initialized = { ...state, stock: state.stock.map(item => item.id === parentId && item.ensemble && !item.assemblyHistory?.length
    ? record(item, event('Creare', item)) : item) };
  const updatedState = plan.reduce((next, entry) => {
    if (entry.commercial) {
      const original = entry.part || entry.edit || entry.preview || next.stock.find(item => item.id === entry.id);
      const commercial = { ...entry.commercial };
      if (commercial.qrCode && commercial.qrCode !== original?.qrCode) {
        commercial.qrCode = sameQr(commercial.qrCode, original?.qrCode) ? original.qrCode : canonicalQr(commercial.qrCode);
        if (!commercial.qrCode) throw new Error('QR-ul componentei trebuie să respecte formatul KOW-1 – KOW-99999999.');
      }
      if (commercial.price !== undefined || commercial.currency !== undefined) {
        const raw = commercial.price ?? original?.price;
        const priced = readPrice(raw, commercial.currency || original?.currency || readPrice(original?.price)?.currency);
        if (!priced && String(raw ?? '').trim()) throw new Error('Preț individual invalid.');
        commercial.price = priced ? `${priced.amount} ${priced.currency}` : '';
        if (priced) commercial.currency = priced.currency;
      }
      entry = entry.part ? { ...entry, part: { ...entry.part, ...commercial } }
        : { ...entry, edit: { ...entry.edit, ...commercial } };
    }
    if (entry.detach) return detachAssemblyPart(next, entry.detach, entry.destination);
    if (entry.unitId) {
      const source = next.stock.find(item => item.id === entry.id && !item.assemblyParentId);
      if (!available(source)) throw new Error('Lotul de unități a fost modificat. Reia asocierea.');
      const unit = individualStockUnit(source, entry.unitId);
      const remaining = (source.units || unitsOf(source)).filter(row => row.id !== entry.unitId);
      const updated = { ...next, stock: next.stock.map(item => item.id === source.id
        ? { ...item, units: remaining, quantity: remaining.length } : item) };
      return applyAssemblyPlan(updated, parentId, [{ part: { ...unit, ...entry.edit, id: unit.id }, slot: entry.slot, children: entry.children }]);
    }
    if (!entry.part) {
      const previous = next.stock.find(item => item.id === entry.id);
      if (!previous) throw new Error('Piesa asociată nu mai este în stoc.');
      let updated = next;
      if (entry.edit) {
        const qr = entry.edit.qrCode;
        if (qr && previous.inlineBatch && Number(previous.quantity) > 1 && qr !== previous.qrCode) {
          throw new Error('Exemplarele cu QR individual se adaugă separat.');
        }
        if (qr && (!validQr(qr) || qr !== previous.qrCode && inventoryQrTaken(next, qr))) throw new Error('QR-ul componentei este deja folosit.');
        const edit = entry.edit.engineAnnexOwn ? entry.edit : editEngineAnnex(previous, completeEngineOwner(next.stock, previous), entry.edit);
        updated = { ...next, stock: next.stock.map(item => item.id === entry.id ? { ...item, ...edit, id: item.id } : item),
          usedQr: qr && qr !== previous.qrCode ? [...next.usedQr, qr] : next.usedQr };
      }
      return linkAssemblyPart(applyAssemblyPlan(updated, entry.id, entry.children || []), parentId, entry.id, entry.slot);
    }
    const child = entry.part;
    if (child.qrCode && !validQr(child.qrCode)) throw new Error('QR-ul componentei este invalid.');
    if (next.stock.some(item => item.id === child.id) || next.drafts.some(item => item.id === child.id)) throw new Error('Identitatea piesei este deja folosită.');
    if (validQr(child.qrCode) && inventoryQrTaken(next, child.qrCode)) throw new Error('QR-ul componentei este deja folosit.');
    const quantity = child.inlineBatch ? Number(child.quantity ?? 1) : 1;
    if (!Number.isSafeInteger(quantity) || quantity <= 0 ||
        quantity > 1 && (child.qrCode || child.ensemble || entry.children?.length)) {
      throw new Error('Exemplarele cu QR individual sau subansamblu se adaugă separat.');
    }
    const saved = { ...child, quantity };
    const added = { ...next, stock: [...next.stock, saved],
      usedQr: validQr(child.qrCode) ? [...next.usedQr, child.qrCode] : next.usedQr };
    return linkAssemblyPart(applyAssemblyPlan(added, child.id, entry.children || []), parentId, child.id, entry.slot);
  }, initialized);
  const owner = updatedState.stock.find(part => part.id === parentId);
  if (owner?.category !== 'motor' || owner.subcategory !== 'turbosuflanta' || owner.engineLeaf) return synchronizeEngineAnnexes(updatedState);
  const shared = Object.fromEntries(locationKeys.map(key => [key, owner[key]]));
  return { ...updatedState, stock: updatedState.stock.map(part => part.assemblyParentId === owner.id ? { ...part, ...shared } : part) };
}

export function detachAssemblyPart(state, childId, destination = 'draft', replace = false) {
  const child = state.stock.find(item => item.id === childId);
  if (!available(child) || !child.assemblyParentId) throw new Error('Componenta nu mai este disponibilă în ansamblu.');
  const parentId = child.assemblyParentId;
  const { assemblyParentId, assemblySlot, engineAnnexOwn, ...part } = child;
  if (destination === 'stock' && (!validQr(part.qrCode) || !part.location || !String(part.price ?? '').trim())) {
    throw new Error('Pentru stoc sunt necesare QR, locație și preț. Poți folosi De postat.');
  }
  return { ...state, stock: state.stock.flatMap(item => {
    if (item.id === childId) return destination === 'draft' ? [] : [part];
    if (item.id === parentId) return [record(item, event(replace ? 'Înlocuire' : 'Detașare', child))];
    return [item];
  }), drafts: destination === 'draft' ? [{ ...part, assemblyDraft: true, reservedQr: part.qrCode || '', parentQr: state.stock.find(item => item.id === parentId)?.qrCode || '' }, ...state.drafts] : state.drafts };
}

export function dismantleAssembly(state, id) {
  const parent = state.stock.find(item => item.id === id);
  if (!available(parent) || !parent.ensemble) throw new Error('Ansamblul nu mai este disponibil.');
  const detached = ensembleChildren(state.stock, id).reduce((next, child) => detachAssemblyPart(next, child.id), state);
  const saved = detached.stock.find(item => item.id === id);
  return { ...detached, stock: detached.stock.filter(item => item.id !== id),
    archivedParts: [{ id: identity(), kind: 'assembly', date: new Date().toISOString(), part: { ...record(saved, event('Dezmembrare')), quantity: 0 } }, ...detached.archivedParts] };
}

const slotDefinitions = { fata_completa: frontSlots };
export const assemblySlotsFor = (subcategory, hayonType) => subcategory === 'portbagaj'
  ? hayonTypes[hayonType]?.slots || [] : slotDefinitions[subcategory] || [];

export function ensembleState(stock, part) {
  const direct = ensembleChildren(stock, part.id, false);
  const unavailable = members => members.some(item => !available(item) &&
    !members.some(row => row.assemblySlot === item.assemblySlot && available(row)));
  const isMissing = slot => !direct.some(item => item.assemblySlot === slot && available(item));
  const requiredSlots = (part.category === 'motor' ? engineSlots(part) : assemblySlotsFor(part.subcategory, part.hayonType)).filter(slot => !slot.optional);
  const children = ensembleDescendants(stock, part.id);
  const missing = children.some(item => (item.units || []).some(unit => unit.soldAccessoryIds?.length) ||
    unavailable(ensembleChildren(stock, item.id, false)));
  return { children, available: direct.filter(available).length, empty: requiredSlots.length > 0 && !direct.some(available),
    incomplete: requiredSlots.some(slot => isMissing(slot.id)) || missing || unavailable(direct) || !!part.assemblyHistory?.some(entry =>
      ['Detașare', 'Înlocuire'].includes(entry.type) && isMissing(entry.slot)) };
}

function ancestorIds(stock, part) {
  const ids = [];
  let id = part.assemblyParentId;
  while (id && !ids.includes(id)) {
    ids.push(id);
    id = stock.find(item => item.id === id)?.assemblyParentId;
  }
  return ids;
}

export function sellEnsemble(state, request, sellPart) {
  state = synchronizeEngineAnnexes(state);
  const parent = state.stock.find(item => item.id === request.partId);
  if (!parent?.ensemble) {
    const next = sellPart(state, request);
    if (!parent?.assemblyParentId || next === state) return next;
    const sale = next.sales[0];
    const ancestors = ancestorIds(state.stock, parent);
    const sold = next.stock.find(item => item.id === parent.id);
    const entry = { ...sale, assemblyAncestorIds: ancestors,
      ...(!available(sold) && !sale.accessorySource ? {
        assemblyItems: [{ ...parent, units: sale.physicalUnits || sale.units }], assemblyRootId: ancestors.at(-1),
      } : {}) };
    return { ...next, sales: [entry, ...next.sales.slice(1)],
      stock: next.stock.map(item => ancestors.includes(item.id)
        ? record({ ...item, reviewAssemblyPrice: true }, event('Vânzare', parent)) : item) };
  }
  const previous = [...state.sales, ...state.archivedSales, ...(state.returnAudit || [])].find(sale => sale.id === request.id);
  if (previous?.partId === request.partId) return state;
  if (previous) throw new Error('Identificator de vânzare duplicat.');
  const descendants = ensembleDescendants(state.stock, parent.id);
  const chosen = request.assemblyIds || [parent.id];
  if (!chosen.length || new Set(chosen).size !== chosen.length ||
    chosen.some(id => id !== parent.id && !descendants.some(item => item.id === id))) throw new Error('Verifică piesele disponibile.');
  assertEngineSale(parent, descendants, chosen, request.dismantleRemaining);
  const selected = chosen.includes(parent.id) ? [parent, ...descendants] : descendants.filter(item =>
    chosen.includes(item.id) || chosen.some(id => ensembleDescendants(state.stock, id).some(child => child.id === item.id)));
  const next = sellPart(state, { ...request, units: undefined, quantity: 1 });
  if (next === state) return state;
  const principals = chosen.map(id => selected.find(item => item.id === id));
  const commonProvenance = key => principals.every(item => (item?.[key] || null) === (principals[0]?.[key] || null))
    ? principals[0]?.[key] || null : null;
  const sale = { ...next.sales[0], lotId: commonProvenance('lotId'), donorCarId: commonProvenance('donorCarId'),
    units: undefined, assemblyItems: selected, assemblyRootId: parent.id, assemblyAncestorIds: ancestorIds(state.stock, parent),
    originalPart: chosen.includes(parent.id) ? parent : { ...(selected.length === 1 ? selected[0] : parent),
      partName: selected.map(item => item.partName).join(' · '), photos: [...new Set(selected.flatMap(item => item.photos || []))] } };
  const transaction = { ...next, sales: [sale, ...next.sales.slice(1)],
    stock: state.stock.map(item => {
      const updated = selected.some(row => row.id === item.id) ? { ...item, quantity: 0 } : item;
      return item.id === parent.id ? record({ ...updated, reviewAssemblyPrice: !chosen.includes(parent.id) }, event('Vânzare', selected[0])) : updated;
    }) };
  if (!request.dismantleRemaining || chosen.includes(parent.id)) return transaction;
  if (!engineRoots.has(parent.subcategory)) return dismantleAssembly(transaction, parent.id);
  const moved = ensembleChildren(transaction.stock, parent.id).reduce((next, child) => detachAssemblyPart(next, child.id), transaction);
  return { ...moved, stock: moved.stock.map(part => part.id === parent.id ? { ...part, quantity: 0, engineTransferred: true } : part) };
}

export function returnEnsemble(state, id, input, returnSale) {
  const sale = [...state.sales, ...state.archivedSales].find(item => item.id === id);
  if (!sale?.assemblyItems) {
    const next = returnSale(state, id, input);
    return sale?.assemblyAncestorIds?.length ? { ...next, stock: next.stock.map(item => sale.assemblyAncestorIds.includes(item.id)
      ? record(item, event('Retur', sale.originalPart)) : item) } : next;
  }
  if (!input.reason?.trim() || !['stock', 'defect'].includes(input.destination)) throw new Error('Completează motivul și destinația returului.');
  const selected = sale.assemblyItems;
  const newQr = input.newQr && input.newQr !== sale.qrCode ? input.newQr : '';
  const ids = new Set(selected.map(item => item.id));
  const split = input.separateAssembly || input.destination === 'defect' || !!newQr;
  const restored = selected.map(item => {
    const parent = state.stock.find(row => row.id === item.assemblyParentId);
    const canJoin = !split && (ids.has(item.assemblyParentId) || (available(parent) || parent?.engineTransferred) &&
      !ensembleChildren(state.stock, parent.id).some(row => row.assemblySlot === item.assemblySlot));
    const { assemblyParentId, assemblySlot, ...part } = item;
    return canJoin ? item : part;
  });
  if (newQr && (restored.length !== 1 || !validQr(newQr) || inventoryQrTaken(state, newQr))) throw new Error('Noul QR poate fi folosit doar la o singură piesă și trebuie să fie liber.');
  const now = new Date().toISOString();
  const parts = restored.map(item => {
    const row = newQr ? { ...item, qrCode: newQr } : item;
    if (!row.ensemble) return row;
    const saved = state.stock.find(part => part.id === row.id);
    return record({ ...row, assemblyHistory: saved?.assemblyHistory || row.assemblyHistory }, event('Retur', row, now));
  });
  if (parts.some(part => state.stock.some(item => item.id === part.id && available(item)))) throw new Error('O piesă returnată se află deja în stoc.');
  const entry = { ...sale, returnedAt: now, returnReason: input.reason.trim(), returnDestination: input.destination,
    audit: [...(sale.audit || []), { type: 'Retur', date: now, reason: input.reason, reversedRon: sale.totalRon }] };
  const eligible = part => input.destination === 'stock' && (part.assemblyParentId || validQr(part.qrCode));
  return { ...state, sales: state.sales.filter(item => item.id !== id), archivedSales: state.archivedSales.filter(item => item.id !== id),
    returnAudit: [entry, ...(state.returnAudit || [])],
    stock: [...parts.filter(eligible), ...state.stock.filter(item => !ids.has(item.id)).map(item =>
      item.id === sale.assemblyRootId || sale.assemblyAncestorIds?.includes(item.id)
        ? record(item.engineTransferred && parts.some(part => part.assemblyParentId === item.id)
          ? { ...item, quantity: 1, engineTransferred: false } : item, event('Retur', parts[0], now)) : item)],
    usedQr: newQr ? [...state.usedQr, newQr] : state.usedQr,
    drafts: [...(input.destination === 'stock' ? parts.filter(item => !eligible(item)).map(item => ({ ...item, assemblyDraft: true, reservedQr: '' })) : []), ...state.drafts],
    returnedDefects: [...(input.destination === 'defect' ? parts.map(part => ({ id: identity(), date: now, reason: input.reason, part: { ...part, condition: 'Defectă' } })) : []),
      ...(state.returnedDefects || [])] };
}

export function ensembleFinances(stock, sales, part) {
  const children = ensembleChildren(stock, part.id);
  const summary = priceTotals(children);
  const remaining = summary.totals.RON || 0;
  const related = new Set([part.id, ...ensembleDescendants(stock, part.id, false).map(item => item.id)]);
  const receiptTotals = { RON: 0 };
  for (const sale of sales) {
    if (sale.returnedAt || !(sale.assemblyRootId === part.id || sale.assemblyAncestorIds?.includes(part.id) || related.has(sale.partId))) continue;
    const { amount, currency } = saleAmount(sale);
    receiptTotals[currency] = (receiptTotals[currency] || 0) + amount;
  }
  const receipts = receiptTotals.RON;
  const comparableReceipts = Object.keys(receiptTotals).length === 1;
  if (!comparableReceipts && receipts === 0) delete receiptTotals.RON;
  const parsedCost = String(part.assemblyCost ?? '').trim() ? Number(String(part.assemblyCost).replace(',', '.')) : null;
  const cost = Number.isFinite(parsedCost) ? parsedCost : null;
  return { remaining, totals: summary.totals, missingPrices: summary.missing, receipts, receiptTotals, cost,
    difference: comparableDifference(part, summary),
    recovery: comparableReceipts && cost > 0 ? 100 * receipts / cost : null,
    toRecover: !comparableReceipts || cost === null ? null : Math.max(cost - receipts, 0),
    margin: !comparableReceipts || cost === null || summary.missing || Object.keys(summary.totals).some(currency => currency !== 'RON') ? null : receipts + remaining - cost };
}
