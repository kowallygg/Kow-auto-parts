export const shelfFields = [['shelf', 'Raft'], ['column', 'Coloană'], ['level', 'Nivel']];
export const shelfLocation = type => ['Depozit', 'Afară'].includes(type);

export function formatPartLocation(part) {
  const { locationType: type } = part;
  if (!type) return part.location || '';
  if (shelfLocation(type)) return `${type} - ${shelfFields.map(([key, label]) => `${label}: ${part[key] || '-'}`).join(', ')}`;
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
