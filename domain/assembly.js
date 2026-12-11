export const COMPLETE = 'Completă';
export const INCOMPLETE = 'Incompletă';
export const EMPTY = 'Goală';

const legacy = { completa: COMPLETE, incompleta: INCOMPLETE, goala: EMPTY };
export const assemblyStatuses = [COMPLETE, INCOMPLETE, EMPTY];
export const legacyAssemblyType = status => Object.keys(legacy).find(key => legacy[key] === status);

const assemblies = new Set(['bara_fata', 'bara_spate', 'aripa_fata', 'capota', 'portbagaj', 'usa', 'carenaj', 'scuturi', 'trapa_panoramic', 'faruri', 'stopuri', 'trager', 'maner', 'ornament', 'bandou']);
export const isAssembly = part => (part.individualHandleSlot || part.discriminator !== 'individual-position') && !!(part.baraFata || assemblyStatuses.includes(part.assemblyStatus) || assemblies.has(part.bodywork?.id) ||
  assemblies.has(part.subcategory) && (!part.category || part.category === 'caroserie') ||
  !part.bodywork?.id && (part.bodywork?.state || part.bodywork?.components?.length));

export function manualAssemblyStatus(part) {
  if (!isAssembly(part)) return undefined;
  const value = part.assemblyStatus || part.baraFata?.type || part.bodywork?.state;
  return assemblyStatuses.includes(value) ? value : legacy[String(value || '').toLowerCase()] || COMPLETE;
}

export function unitAssemblyStatus(part, unit) {
  const manual = unit?.manualAssemblyStatus || manualAssemblyStatus(part);
  if (!manual || manual === EMPTY || !unit?.soldAccessoryIds?.length) return manual;
  return unit.components?.length ? INCOMPLETE : EMPTY;
}

export function assemblyStatusLabels(part) {
  if (!isAssembly(part) || ['maner', 'ornament', 'bandou'].includes(part.bodywork?.id || part.subcategory)) return [];
  const units = part.units || [];
  return [...new Set(units.length ? units.map(unit => unitAssemblyStatus(part, unit)) : [manualAssemblyStatus(part)])];
}

export function markAccessoriesRemoved(unit, removed, remaining) {
  return { ...unit, components: remaining,
    soldAccessoryIds: [...new Set([...(unit.soldAccessoryIds || []), ...removed.map(item => item.id)])] };
}
