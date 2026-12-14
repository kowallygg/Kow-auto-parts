export const shelfFields = [['shelf', 'Raft'], ['column', 'Coloană'], ['level', 'Nivel']];
export const shelfLocation = type => ['Depozit', 'Afară'].includes(type);

export function formatPartLocation(part) {
  const { locationType: type } = part;
  if (!type) return part.location || '';
  if (shelfLocation(type)) return `${type} - ${shelfFields.map(([key, label]) => `${label}: ${part[key] || '-'}`).join(', ')}${part.locationDetails ? ' · ' + part.locationDetails : ''}`;
  return `${type} - ${part.locationDetails || '-'}`;
}

export function assemblyLocation(parent, components) {
  if (!components.length) return parent.location || '';
  const locations = components.map(item => item.location || formatPartLocation(item));
  if (!locations.every(value => value === locations[0])) return 'Locații multiple';
  return locations.length === 1 || !locations[0]?.includes(': -') && !locations[0]?.endsWith(' - -') ? locations[0] : '';
}

export function compactPartLocation(part) {
  if (shelfLocation(part.locationType)) {
    return `${part.locationType} · ${shelfFields.map(([key]) => part[key] || '—').join(' / ')}`;
  }
  if (part.locationType) return [part.locationType, part.locationDetails].filter(Boolean).join(' · ');
  return part.location || 'Locație nespecificată';
}

export function migrateYard(part) {
  if (!part || !(part.locationType === 'Curte' || /^Curte(?:$|\s*[-–·:])/i.test(part.location || ''))) return part;
  const old = part.location?.replace(/^Curte\s*[-–·:]?\s*/i, '').trim();
  const details = part.locationDetails || (old !== '-' ? old : '') || '';
  const next = { ...part, locationType: 'Afară', locationDetails: details };
  return { ...next, location: formatPartLocation(next) };
}

export function migrateYardInventory(state) {
  const stock = state.stock.map(migrateYard);
  const drafts = state.drafts.map(migrateYard);
  return stock.some((part, i) => part !== state.stock[i]) || drafts.some((part, i) => part !== state.drafts[i])
    ? { ...state, stock, drafts } : state;
}
