import { engineCodeKey } from './engineIdentification.js';

// These are historical user-entered associations, not a technical interchange database.
// A group saved together contributes direct, bidirectional pairs. Never infer a
// transitive relationship between groups that happened to share a code.
const codeKey = value => typeof value === 'string' || typeof value === 'number' ? engineCodeKey(value) : '';
const pairFor = (first, second) => {
  const pair = [codeKey(first), codeKey(second)].sort();
  return pair[0] && pair[0] !== pair[1] ? pair : null;
};
const pairId = pair => JSON.stringify(pair);
const pairsFrom = memory => (Array.isArray(memory) ? memory : []).flatMap(pair => {
  const normalized = Array.isArray(pair) && pair.length === 2 ? pairFor(...pair) : null;
  return normalized ? [normalized] : [];
});

export function rememberEngineCompatibility(memory, records) {
  const pairs = new Map(pairsFrom(memory).map(pair => [pairId(pair), pair]));
  for (const record of records || []) {
    if (!record || record.engineImplicit || !codeKey(record.engineCode) || !Array.isArray(record.compatibleEngineCodes)) continue;
    const codes = [...new Set([codeKey(record.engineCode), ...record.compatibleEngineCodes.map(codeKey)].filter(Boolean))];
    for (let i = 0; i < codes.length; i++) {
      for (let j = i + 1; j < codes.length; j++) {
        const pair = pairFor(codes[i], codes[j]);
        const key = pairId(pair);
        if (!pairs.has(key)) pairs.set(key, pair);
      }
    }
  }
  const result = [...pairs.values()];
  return Array.isArray(memory) && JSON.stringify(memory) === JSON.stringify(result) ? memory : result;
}

export function suggestedEngineCodes(memory, original, existing = []) {
  const source = codeKey(original);
  if (!source) return [];
  const excluded = new Set([source, ...(Array.isArray(existing) ? existing.map(codeKey) : [])]);
  const suggestions = new Set();
  for (const [first, second] of pairsFrom(memory)) {
    const candidate = first === source ? second : second === source ? first : '';
    if (candidate && !excluded.has(candidate)) suggestions.add(candidate);
  }
  return [...suggestions].sort();
}

// Seed old inventories from their actual published/archived records. Do not
// learn from unfinished drafts, free text, search terms or donor-car guesses.
export function initializeEngineCompatibility(state) {
  const records = [...(state.stock || []),
    ...['sales', 'archivedSales', 'returnAudit'].flatMap(key => (state[key] || []).flatMap(sale =>
      [sale.originalPart || sale, ...(Array.isArray(sale.assemblyItems) ? sale.assemblyItems : [])])),
    ...['archivedParts', 'trash', 'returnedDefects'].flatMap(key => (state[key] || []).map(entry => entry.part)),
  ];
  const memory = rememberEngineCompatibility(state.engineCompatibilityMemory, records);
  return memory === state.engineCompatibilityMemory ? state : { ...state, engineCompatibilityMemory: memory };
}

// Learn only from published stock, during the same durable transaction as the
// listing. Deletion or sale cannot remove previously remembered associations.
export function updateEngineCompatibility(previous, next) {
  if (next === previous) return next;
  if (!Array.isArray(next.engineCompatibilityMemory)) return initializeEngineCompatibility(next);
  if (next.stock === previous.stock) return next;
  const before = new Map(previous.stock.map(part => [part.id, part]));
  const changed = next.stock.filter(part => {
    const old = before.get(part.id);
    return !old || old.engineCode !== part.engineCode || old.compatibleEngineCodes !== part.compatibleEngineCodes;
  });
  if (!changed.length) return next;
  const memory = rememberEngineCompatibility(next.engineCompatibilityMemory, changed);
  return memory === next.engineCompatibilityMemory ? next : { ...next, engineCompatibilityMemory: memory };
}
