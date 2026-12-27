import { completeEngineOwner, synchronizeEngineAnnexes } from './engineAnnexes.js';
import { formatPartLocation } from './partLocation.js';
import { canonicalQr, qrKey, sameQr } from './qr.js';
import { inventoryQrTaken } from './inventory.js';

const available = row => Number(row.quantity ?? 1) > 0;
export function moveLocations(state, ids, location) {
  const selected = new Set(ids);
  if (!selected.size || !['Depozit', 'Afară', 'Pe mașină', 'Altă zonă'].includes(location.locationType) ||
      location.locationType === 'Pe mașină' && !location.locationCarId ||
      state.stock.filter(row => available(row) && selected.has(row.id)).length !== selected.size) {
    throw new Error('Selecția sau destinația s-a schimbat.');
  }
  if (state.stock.some(row => selected.has(row.id) && completeEngineOwner(state.stock, row) &&
      !selected.has(completeEngineOwner(state.stock, row).id))) throw new Error('Mută motorul complet pentru a actualiza locația anexelor.');
  const affectedTurbo = state.stock.filter(row => !completeEngineOwner(state.stock, row) && row.subcategory === 'turbosuflanta' && !row.engineLeaf &&
    (selected.has(row.id) || state.stock.some(child => child.assemblyParentId === row.id && selected.has(child.id))));
  if (affectedTurbo.some(row => !selected.has(row.id) ||
      state.stock.some(child => available(child) && child.assemblyParentId === row.id && !selected.has(child.id)))) {
    throw new Error('Selectează ansamblul turbo și toate turbinele sale disponibile pentru mutare.');
  }
  const patch = { shelf: '', column: '', level: '', locationDetails: '', locationCarId: null, ...location };
  return synchronizeEngineAnnexes({ ...state, stock: state.stock.map(row => selected.has(row.id)
    ? { ...row, ...patch, location: formatPartLocation(patch) } : row) });
}

export function assignInventoryQr(state, id, candidate) {
  const part = state.stock.find(row => row.id === id && available(row));
  if (!part) throw new Error('Piesa nu mai este în stoc.');
  if (part.qrCode && sameQr(part.qrCode, candidate)) return state;
  const qr = canonicalQr(candidate);
  if (!qr || inventoryQrTaken(state, qr)) throw new Error('QR invalid sau deja folosit.');
  return { ...state, usedQr: [...state.usedQr, qr],
    stock: state.stock.map(row => row.id === id ? { ...row, qrCode: qr } : row) };
}

export function qrAudit(rows) {
  const groups = new Map();
  const missing = [];
  for (const row of rows.filter(available)) {
    if (!row.qrCode) missing.push(row);
    else {
      const key = qrKey(row.qrCode);
      groups.set(key, [...(groups.get(key) || []), row]);
    }
  }
  return { missing, duplicates: [...groups.values()].filter(group => group.length > 1).flat() };
}
