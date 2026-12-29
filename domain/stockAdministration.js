import { identity } from './inventory.js';

export function deleteListings(state, ids, date = new Date().toISOString()) {
  const selection = new Set(ids);
  const rows = state.stock.filter(part => selection.has(part.id) && Number(part.quantity ?? 1) > 0);
  if (!rows.length || rows.length !== selection.size) throw new Error('Selecția nu mai corespunde stocului.');
  if (state.stock.some(part => part.assemblyParentId &&
      selection.has(part.id) !== selection.has(part.assemblyParentId) &&
      (selection.has(part.assemblyParentId) || Number(part.quantity ?? 1) > 0))) {
    throw new Error('Selecția ar despărți un ansamblu. Selectează toate piesele legate sau detașează întâi componenta.');
  }
  const batchId = identity();
  return { ...state, stock: state.stock.filter(part => !selection.has(part.id)),
    trash: [...rows.map(part => ({ id: identity(), date, batchId, kind: 'trash', part })), ...state.trash],
    lastPart: selection.has(state.lastPart?.id) || rows.some(row => row.qrCode && row.qrCode === state.lastPart?.qrCode)
      ? null : state.lastPart };
}

export function resetSalesHistory(state) {
  const strip = part => ({
    ...part,
    ...(part.returns ? { returns: [] } : {}),
    ...(part.assemblyHistory ? { assemblyHistory: part.assemblyHistory.filter(event => !/^(vânzare|retur|anulare)/i.test(event.type || '')) } : {}),
  });
  const cleanEntries = rows => (rows || []).map(entry => ({ ...entry, part: strip(entry.part || {}) }));
  return { ...state, sales: [], archivedSales: [], returnAudit: [], returnedDefects: [],
    stock: state.stock.map(strip), drafts: (state.drafts || []).map(strip),
    trash: cleanEntries(state.trash), archivedParts: cleanEntries(state.archivedParts),
    lastPart: state.lastPart ? strip(state.lastPart) : state.lastPart,
  };
}
