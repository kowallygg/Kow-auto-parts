const unpainted = new Set(['carenaj', 'scuturi', 'grila', 'geamuri', 'trapa_panoramic', 'parbriz', 'luneta', 'faruri', 'stopuri', 'trager']);
export const hasPaintFields = (id, category) => category !== 'motor' && !unpainted.has(id);

export function fixedPartPosition(id, bodywork) {
  if (['bara_fata', 'capota', 'parbriz'].includes(id)) return 'Față';
  if (['bara_spate', 'portbagaj', 'luneta'].includes(id)) return 'Spate';
  if (id === 'geamuri') {
    const glass = bodywork?.fields?.['Tip geam'];
    if (glass === 'Parbriz') return 'Față';
    if (glass === 'Lunetă') return 'Spate';
  }
  return '';
}

export const partPositions = [
  'Stânga', 'Dreapta', 'Față', 'Spate', 'Stânga față', 'Stânga spate',
  'Dreapta față', 'Dreapta spate', 'Mijloc', 'Sus', 'Jos',
];

export const positionsOf = value => Array.isArray(value) ? value : String(value || '').split(',').map(position => position.trim()).filter(Boolean);

export const hideGeneralBodyCodes = id => ['capota', 'aripa_fata', 'aripa_spate', 'usa', 'portbagaj', 'fata_completa'].includes(id);
