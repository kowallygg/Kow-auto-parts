import { compatibleEngineCodes, engineCodeKey, engineSourceFields } from './engineIdentification.js';

const locationFields = ['location', 'locationType', 'shelf', 'column', 'level', 'locationDetails', 'locationCarId'];
const provenance = ['lotId', 'lotName', 'donorCarId', 'donorCarName', 'vin'];
const listFields = ['compatibleEngineCodes', 'compatibleYears', 'compatibilities'];
const values = value => Array.isArray(value) ? value : [];
const fold = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const pairKey = row => JSON.stringify([fold(row?.make), fold(row?.model)]);

function mergeList(key, ...lists) {
  const rows = lists.flatMap(values);
  if (key === 'compatibleYears') return [...new Set(rows.map(String))].sort();
  if (key === 'compatibleEngineCodes') return compatibleEngineCodes(rows);
  const pairs = new Map();
  for (const row of rows.filter(Boolean)) {
    const id = pairKey(row);
    const previous = pairs.get(id);
    pairs.set(id, previous ? { ...previous, years: mergeList('compatibleYears', previous.years, row.years) } : row);
  }
  return [...pairs.values()];
}

export function completeEngineOwner(stock, part) {
  const seen = new Set([part.id]);
  let cursor = part;
  while (cursor?.assemblyParentId && !seen.has(cursor.assemblyParentId)) {
    seen.add(cursor.assemblyParentId);
    const owner = stock.find(row => row.id === cursor.assemblyParentId);
    if (owner?.category === 'motor' && owner.subcategory === 'motor_complet') {
      return cursor.assemblySlot?.startsWith('anexa-') ? owner : undefined;
    }
    cursor = owner;
  }
}

export function projectEngineAnnex(part, owner) {
  if (!owner) return part;
  const keys = [...engineSourceFields, ...provenance];
  const own = part.engineAnnexOwn || {
    scalars: Object.fromEntries(keys.filter(key => part[key] != null && part[key] !== '').map(key => [key, part[key]])),
    ...Object.fromEntries(listFields.filter(key => values(part[key]).length).map(key => [key, part[key]])),
  };
  const effective = { ...part, engineAnnexOwn: own };
  for (const key of keys) {
    const value = own.scalars?.[key] ?? owner[key];
    if (value !== undefined || key in effective) effective[key] = value;
  }
  if (owner.locationType || owner.location) {
    for (const key of locationFields) {
      if (owner[key] !== undefined || key in effective) effective[key] = owner[key];
    }
  }
  for (const key of listFields) effective[key] = mergeList(key, owner[key], own[key]);
  effective.compatibleEngineCodes = compatibleEngineCodes(effective.compatibleEngineCodes, effective.engineCode);
  return JSON.stringify(effective) === JSON.stringify(part) ? part : effective;
}

export function editEngineAnnex(part, owner, patch) {
  if (!owner) return patch;
  const scalars = [...engineSourceFields, ...provenance];
  if (!listFields.some(key => Object.hasOwn(patch, key)) &&
      !scalars.some(key => Object.hasOwn(patch, key) && patch[key] !== part[key])) return patch;
  const own = { ...projectEngineAnnex(part, owner).engineAnnexOwn };
  for (const key of scalars.filter(key => Object.hasOwn(patch, key) && patch[key] !== part[key])) {
    own.scalars = { ...own.scalars, [key]: patch[key] };
  }
  for (const key of listFields.filter(key => Object.hasOwn(patch, key))) {
    const before = values(own[key]);
    const baseline = values(owner[key]);
    if (key === 'compatibilities') {
      own[key] = values(patch[key]).flatMap(row => {
        const original = baseline.find(base => pairKey(base) === pairKey(row));
        const retained = before.find(base => pairKey(base) === pairKey(row));
        if (!original) return [row];
        const years = values(row.years).filter(value => values(retained?.years).includes(value) || !values(original.years).includes(value));
        return retained || years.length ? [{ ...(retained || row), years }] : [];
      });
    } else {
      const keyOf = key === 'compatibleEngineCodes' ? engineCodeKey : String;
      const inherited = new Set(baseline.map(keyOf));
      const retained = new Set(before.map(keyOf));
      own[key] = values(patch[key]).filter(value => !inherited.has(keyOf(value)) || retained.has(keyOf(value)));
    }
  }
  return { ...patch, engineAnnexOwn: own };
}

export function synchronizeEngineAnnexes(state) {
  let changed = false;
  const stock = state.stock.map(part => {
    if (!part.assemblyParentId || Number(part.quantity ?? 1) <= 0) return part;
    const owner = completeEngineOwner(state.stock, part);
    if (!owner || Number(owner.quantity ?? 1) <= 0) return part;
    const next = projectEngineAnnex(part, owner);
    changed ||= next !== part;
    return next;
  });
  return changed ? { ...state, stock } : state;
}
