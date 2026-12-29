export const engineSpecifications = ['displacementCc', 'power', 'fuelType'];
export const engineSourceFields = ['carMake', 'carModel', 'year', 'engine', 'engineCode', 'km', ...engineSpecifications];

export const engineCodeKey = value => String(value ?? '').replace(/\s+/g, '').toUpperCase();

export function compatibleEngineCodes(values, original) {
  const seen = new Set([engineCodeKey(original), '']);
  return (Array.isArray(values) ? values : []).filter(value => {
    const key = engineCodeKey(value);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function engineIdentification(part = {}) {
  const legacy = part.bodywork?.fields;
  const displacement = String(legacy?.Cilindree ?? '').trim();
  const power = String(legacy?.['Putere (CP/kW)'] ?? '').trim();
  return {
    displacementCc: part.displacementCc ?? (/^\d+(?:\s*cm[³3])?$/i.test(displacement) ? displacement.replace(/\s*cm[³3]$/i, '') : ''),
    power: part.power ?? (/^\d+(?:[.,]\d+)?\s*(?:kW|CP)$/i.test(power) ? power : ''),
    fuelType: part.fuelType ?? '',
    compatibleEngineCodes: compatibleEngineCodes(part.compatibleEngineCodes, part.engineCode),
  };
}

export function migrateEngineIdentification(part) {
  if (part?.category !== 'motor') return part;
  const values = engineIdentification(part);
  const added = Object.fromEntries(engineSpecifications.filter(key => part[key] == null && values[key])
    .map(key => [key, values[key]]));
  if (Array.isArray(part.compatibleEngineCodes) && part.compatibleEngineCodes.length !== values.compatibleEngineCodes.length) {
    added.compatibleEngineCodes = values.compatibleEngineCodes;
  }
  return Object.keys(added).length ? { ...part, ...added } : part;
}
