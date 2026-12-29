import { sameQr } from './qr.js';
import { matchesSaleFilters } from './inventoryFilters.js';
import { findComponent, restoreComponent } from './componentTree.js';
import { isAssembly, manualAssemblyStatus } from './assembly.js';
import { fold, identity, inventoryQrTaken, positionedPartSide, qrOf, unitsOf, validQr } from './inventory.js';
import { matchesPart } from '../partSearch.js';

export const thirtyDays = 30 * 24 * 60 * 60 * 1000;
export const activeStock = part => !!part && Number(part.quantity ?? 1) > 0;
export const expired = (date, now = Date.now()) => Number.isFinite(Date.parse(date)) && now - Date.parse(date) >= thirtyDays;
export const allSales = state => [...state.sales, ...(state.archivedSales || [])];
export const revenueRon = sale => sale.returnedAt ? 0 : Number(sale.totalRon ??
  Number(sale.total || 0) * (sale.currency && sale.currency !== 'RON' ? Number(sale.exchangeRate || 0) : 1)) || 0;

export function archiveDue(state, now = Date.now()) {
  const due = state.sales.filter(sale => expired(sale.date, now));
  if (!due.length) return state;
  return { ...state, sales: state.sales.filter(sale => !due.includes(sale)),
    archivedSales: [...state.archivedSales, ...due.map(sale => ({ ...sale, originalPart: sale.originalPart || salePart(sale, state.stock), archivedAt: new Date(now).toISOString() }))] };
}

export function salePart(sale, stock = []) {
  const legacy = !sale.originalPart && stock.find(item => String(item.id) === String(sale.partId));
  return {
    ...(legacy || {}), ...sale.originalPart, id: sale.partId || sale.originalPart?.id || sale.id,
    partName: sale.originalPart?.partName || sale.partName || legacy?.partName || 'Piesă vândută',
    qrCode: sale.qrCode || sale.originalPart?.qrCode || legacy?.qrCode,
    lotId: sale.lotId ?? sale.originalPart?.lotId ?? legacy?.lotId,
    donorCarId: sale.donorCarId ?? sale.originalPart?.donorCarId ?? legacy?.donorCarId,
    quantity: sale.quantity || 1, units: sale.units,
    photos: sale.originalPart?.photos || sale.photos || legacy?.photos || [],
    price: `${sale.originalUnitPrice ?? sale.unitPrice ?? 0} ${sale.currency || 'RON'}`,
  };
}

export function filteredSales(sales, filters, stock, now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const dateAt = (offset = 0) => new Date(year, month, day + offset);
  const localDate = date => Number.isNaN(date.getTime()) ? '' : [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  const periods = {
    today: [dateAt(), dateAt()], yesterday: [dateAt(-1), dateAt(-1)], week: [dateAt(-6), dateAt()],
    month: [new Date(year, month, 1), dateAt()], lastMonth: [new Date(year, month - 1, 1), new Date(year, month, 0)],
    year: [new Date(year, 0, 1), dateAt()], lastYear: [new Date(year - 1, 0, 1), new Date(year - 1, 11, 31)],
  };
  const [start, end] = filters.period === 'range' ? [filters.from, filters.to] : (periods[filters.period] || []).map(localDate);
  const newest = filters.sort ? filters.sort !== 'old' : filters.reverse;
  const temporal = (a, b) => ((Date.parse(a.date) || 0) - (Date.parse(b.date) || 0)) * (newest ? -1 : 1);
  return sales.filter(sale => {
    const date = localDate(new Date(sale.date));
    const parts = [salePart(sale, stock), ...(sale.assemblyItems || [])];
    return (!(start || end) || (!!date && (!start || date >= start) && (!end || date <= end))) &&
      matchesSaleFilters(sale, parts.filter(part => !filters.query || matchesPart(part, filters.query) ||
        fold(sale.customerName).includes(fold(filters.query)) ||
        (String(filters.query).replace(/\D/g, '') && String(sale.customerPhone || '').replace(/\D/g, '').includes(String(filters.query).replace(/\D/g, '')))), filters);
  }).sort((a, b) => {
    if (['price-up','price-down'].includes(filters.sort)) {
      const first = saleAmount(a), second = saleAmount(b);
      return first.currency.localeCompare(second.currency) || (first.amount - second.amount) * (filters.sort === 'price-up' ? 1 : -1) || temporal(a, b);
    }
    return temporal(a, b);
  });
}

export function saleAmount(sale) {
  const currency = sale.currency || 'RON';
  return currency === 'RON' || sale.totalRon != null || Number(sale.exchangeRate) > 0
    ? { currency: 'RON', amount: revenueRon(sale) } : { currency, amount: Number(sale.total) || 0 };
}

export function filteredSalesTotals(sales) {
  return [...new Map(sales.map(sale => [sale.id, sale])).values()].reduce((result, sale) => {
    if (sale.returnedAt) return result;
    const { currency, amount } = saleAmount(sale);
    return { quantity: result.quantity + Number(sale.quantity ?? 1),
      totals: { ...result.totals, [currency]: (result.totals[currency] || 0) + amount } };
  }, { quantity: 0, totals: {} });
}

function changeSale(state, id, transform) {
  const key = state.sales.some(item => item.id === id) ? 'sales' : 'archivedSales';
  const sale = (state[key] || []).find(item => item.id === id);
  if (!sale) throw new Error('Vânzarea nu mai există.');
  const result = transform(sale);
  const { entry, ...patch } = result;
  return { ...state, ...patch, [key]: state[key].map(item => item.id === id ? entry : item) };
}

const audit = (sale, event, date, details) => [...(sale.audit || []), { event, date, ...details }];

export function editSale(state, id, changes, now = new Date().toISOString()) {
  return changeSale(state, id, sale => {
    const price = Number(changes.unitPrice);
    const rate = !sale.currency || sale.currency === 'RON' ? 1 : Number(changes.exchangeRate);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(rate) || rate <= 0 ||
        !changes.customerName?.trim() || !changes.customerPhone?.trim() || !Number.isFinite(Date.parse(changes.date)) ||
        !changes.reason?.trim()) throw new Error('Verifică prețul, data, cumpărătorul și motivul corecției.');
    const total = Math.round(price * sale.quantity * 100) / 100;
    const { unitPrice, exchangeRate, date, customerName, customerPhone, total: priorTotal, totalRon } = sale;
    return { entry: { ...sale, originalPart: sale.originalPart || salePart(sale, state.stock), unitPrice: price, exchangeRate: rate, date: changes.date, customerName: changes.customerName.trim(),
      customerPhone: changes.customerPhone.trim(), total, totalRon: Math.round(total * rate * 100) / 100,
      audit: audit(sale, 'Corecție', now, { reason: changes.reason.trim(), before: { unitPrice, exchangeRate, date, customerName, customerPhone, total: priorTotal, totalRon } }) } };
  });
}

function restore(state, part, preferredQr, newQr, allowMerge = false) {
  const qr = newQr || preferredQr;
  const linkedBatch = allowMerge && !newQr && part.inlineBatch && !part.qrCode && part.assemblyParentId &&
    state.stock.some(item => item.id === part.assemblyParentId && activeStock(item)) &&
    state.stock.find(item => item.id === part.id && item.assemblyParentId === part.assemblyParentId && item.inlineBatch && !item.qrCode);
  const existing = linkedBatch || state.stock.find(item => qrOf(item) === qr) || state.stock.find(item => sameQr(qrOf(item), qr));
  const merge = existing && allowMerge && !newQr && String(existing.id) === String(part.id) &&
    String(existing.lotId || '') === String(part.lotId || '') && String(existing.donorCarId || '') === String(part.donorCarId || '');
  const units = part.units || unitsOf(part);
  if ((!validQr(qr) && !linkedBatch) || (existing && activeStock(existing) && !merge) ||
    (!newQr && existing && !merge) ||
    (newQr && inventoryQrTaken(state, qr))) {
    throw new Error('QR-ul original nu este disponibil pentru această piesă. Introdu un QR nou.');
  }
  if (merge && activeStock(existing)) {
    const combined = [...(existing.units || unitsOf(existing)), ...units.map(unit => {
      const manual = unit.manualAssemblyStatus || manualAssemblyStatus(part);
      return manual && manual !== manualAssemblyStatus(existing) ? { ...unit, manualAssemblyStatus: manual } : unit;
    })];
    if (new Set(combined.map(unit => unit.id)).size !== combined.length) throw new Error('Unitățile se suprapun. Folosește un QR nou.');
    return { stock: state.stock.map(item => item === existing ? { ...item, quantity: combined.length, units: combined,
      returns: [...new Map([...(item.returns || []), ...(part.returns || [])].map(record => [record.saleId, record])).values()],
      photos: [...new Set([...(item.photos || []), ...(part.photos || [])])] } : item), usedQr: state.usedQr };
  }
  const id = newQr || existing?.id || (state.stock.some(item => item.id === part.id) ? identity() : part.id);
  const saved = { ...part, id, qrCode: qr, quantity: units.length, units };
  return { stock: [saved, ...state.stock.filter(item => item !== existing && item.id !== id)], usedQr: [...new Set([...state.usedQr, qr])] };
}

export function migrateReturns(state) {
  const historical = allSales(state).filter(sale => sale.returnedAt);
  const oldDefects = state.archivedParts.filter(item => item.kind === 'defect');
  if (state.returnAudit && state.returnedDefects && !historical.length && !oldDefects.length) return state;
  return { ...state,
    sales: state.sales.filter(sale => !sale.returnedAt),
    archivedSales: state.archivedSales.filter(sale => !sale.returnedAt),
    archivedParts: state.archivedParts.filter(item => item.kind !== 'defect'),
    returnAudit: [...(state.returnAudit || []), ...historical],
    returnedDefects: [...(state.returnedDefects || []), ...oldDefects],
  };
}

export function returnSale(state, id, input, now = new Date().toISOString()) {
  state = migrateReturns(state);
  if (state.returnAudit.some(item => item.id === id)) throw new Error('Vânzarea a fost deja anulată sau returnată.');
  const sale = allSales(state).find(item => item.id === id);
  if (!sale) throw new Error('Vânzarea nu mai există.');
  const reason = input.reason?.trim();
  if (!['stock', 'defect'].includes(input.destination) || !reason) throw new Error('Completează motivul și destinația returului.');
  const original = salePart(sale, state.stock);
  const originalUnits = original.units || unitsOf(original);
  const units = sale.physicalUnits || sale.units || originalUnits.map(unit => ({ ...unit, id: `retur/${sale.id}/${unit.id}` }));
  const record = { saleId: id, date: now, reason };
  const part = { ...original, units, returns: [...(original.returns || []), record] };
  const preferredQr = qrOf(part);
  const newQr = input.newQr && input.newQr !== preferredQr ? input.newQr : '';
  if (newQr && (!validQr(newQr) || inventoryQrTaken(state, newQr) || state.stock.some(item => item.id === newQr))) throw new Error('Noul QR este deja folosit sau invalid.');
  const entry = { ...sale, returnedAt: now, returnDestination: input.destination, returnReason: reason,
    returnQr: newQr || preferredQr, originalPart: sale.originalPart || original,
    audit: audit(sale, 'Retur', now, { reason, buyer: sale.customerName, reversedRon: revenueRon(sale) }) };
  const next = { ...state, sales: state.sales.filter(item => item.id !== id),
    archivedSales: state.archivedSales.filter(item => item.id !== id), returnAudit: [entry, ...state.returnAudit] };
  if (input.destination === 'stock' && sale.accessorySource && !newQr) {
    const { unitId, component, componentParentId } = sale.accessorySource;
    const source = state.stock.find(item => item.id === sale.partId && qrOf(item) === preferredQr && isAssembly(item));
    const sourceUnits = source && (source.units || unitsOf(source));
    const unit = sourceUnits?.find(item => item.id === unitId);
    if (!unit || findComponent(unit.components, component.id) || componentParentId && !findComponent(unit.components, componentParentId)) {
      throw new Error('Accesoriul nu poate reveni pe unitatea originală. Folosește un QR nou.');
    }
    return { ...next, stock: state.stock.map(item => item !== source ? item : {
      ...item, returns: [...(item.returns || []), record],
      ...(item.bodywork?.activeSlots ? { position: positionedPartSide(item.subcategory,
        restoreComponent(unit.components, component, componentParentId).filter(row => !row.slot || item.bodywork.activeSlots.includes(row.slot))) } : {}),
      ...(item.bodywork ? { bodywork: { ...item.bodywork, components: restoreComponent(item.bodywork.components || [], component, componentParentId) } } : {}),
      units: sourceUnits.map(row => row.id !== unitId ? row : {
        ...row, components: restoreComponent(row.components, component, componentParentId),
        soldAccessoryIds: (row.soldAccessoryIds || []).filter(componentId => componentId !== component.id),
      }),
    }) };
  }
  if (input.destination === 'stock') return { ...next, ...restore(state, part, preferredQr, newQr, true) };
  return { ...next, usedQr: [...new Set([...state.usedQr, newQr || preferredQr].filter(validQr))],
    returnedDefects: [{ id: `retur/${id}`, date: now, reason, kind: 'defect',
      part: { ...part, qrCode: newQr || preferredQr, condition: 'Defectă' } }, ...state.returnedDefects] };
}

export function deleteReturnedDefect(state, id) {
  return { ...state, returnedDefects: state.returnedDefects.filter(item => item.id !== id) };
}

export function trashPart(state, id, now = new Date().toISOString()) {
  const part = state.stock.find(item => item.id === id);
  if (!part || !activeStock(part)) throw new Error('Piesa nu mai este în stocul activ.');
  return { ...state, stock: state.stock.filter(item => item !== part), trash: [{ id: identity(), date: now, kind: 'trash', part }, ...state.trash] };
}

export function actOnTrash(state, id, action, newQr = '', now = new Date().toISOString()) {
  const item = state.trash.find(item => item.id === id);
  if (!item) throw new Error('Înregistrarea nu mai este în coș.');
  if (item.batchId) {
    const linked = state.trash.filter(entry => entry.batchId === item.batchId);
    const ids = new Set([item.part.id]);
    let size;
    do {
      size = ids.size;
      for (const { part } of linked) {
        if (part.assemblyParentId && (ids.has(part.assemblyParentId) || ids.has(part.id))) {
          ids.add(part.id);
          ids.add(part.assemblyParentId);
        }
      }
    } while (ids.size !== size);
    const group = linked.filter(entry => ids.has(entry.part.id));
    if (group.length > 1) {
      if (action !== 'recover' || newQr) throw new Error('Restaurează întâi ansamblul împreună pentru a-i păstra relațiile.');
      if (group.some(({ part }) => state.stock.some(row => row.id === part.id || part.qrCode && sameQr(row.qrCode, part.qrCode)))) {
        throw new Error('Restaurarea ansamblului ar dubla o piesă sau un QR.');
      }
      return { ...state, stock: [...group.map(entry => entry.part), ...state.stock],
        trash: state.trash.filter(entry => !group.includes(entry)) };
    }
  }
  const next = { ...state, trash: state.trash.filter(entry => entry !== item) };
  if (action === 'recover') return { ...next, ...restore(state, item.part, qrOf(item.part), newQr, true) };
  if (action === 'archive') return { ...next, archivedParts: [{ ...item, kind: 'archived', archivedAt: now }, ...state.archivedParts] };
  if (action !== 'delete') throw new Error('Acțiune necunoscută.');
  return next;
}
