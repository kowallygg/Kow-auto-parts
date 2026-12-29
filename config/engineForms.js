import { engineEntries, engineGroups } from './engineCatalog.js';
import { engineDefinitions } from './motor/registry.js';
import { turboModes } from './motor/shared.js';

export { turboModes };
export const engineSchema = id => Object.hasOwn(engineDefinitions, id) ? engineDefinitions[id] : undefined;
export const engineRoots = new Set(['motor_complet', 'motor_gol']);
const slot = (id, name, subcategory, options = {}) => ({ id, name, subcategory, category: 'motor', optional: true, ...options });
export const coreSlots = [
  slot('motor-bloc', 'Bloc motor', 'bloc_motor', { engineCore: true }),
  slot('motor-chiulasa', 'Chiulasă', 'chiulasa', { engineCore: true }),
  slot('motor-capac', 'Capac culbutori', 'capac_culbutori', { engineCore: true }),
  slot('motor-baie', 'Baie ulei', 'baie_ulei', { engineCore: true }),
];
export function engineSlots(parent) {
  const id = parent.subcategory;
  const { flags = {}, fields = {} } = parent.bodywork || {};
  if (engineRoots.has(id)) return [...coreSlots, ...(id === 'motor_complet' ? engineGroups.flatMap(row =>
    row.children.map(item => slot('anexa-' + item.id, item.name, item.id))) : [])];
  if (parent.engineRole === 'piston-set') return [
    slot('piston-set-piston', 'Piston', 'bloc_motor', { engineRole: 'piston', optional: false }),
    slot('piston-set-biela', 'Bielă', 'bloc_motor', { engineRole: 'biela', optional: false }),
  ];
  if (parent.engineLeaf) return [];
  if (id === 'turbosuflanta') {
    const count = Math.max(1, turboModes.indexOf(fields['Configurație turbo']) + 1);
    return Array.from({ length: count }, (_, i) => slot('turbo-' + (i + 1), 'Turbină ' + (i + 1), id, { optional: false, sharedLocation: true }));
  }
  if (id === 'baie_ulei' && flags['Din două bucăți']) return [
    slot('baie-sus', 'Semibaie superioară', id, { optional: false }), slot('baie-jos', 'Baie inferioară', id, { optional: false }),
  ];
  const paired = ['chiulasa', 'capac_culbutori'].includes(id) && flags['Motor V'] ?
    ['Stânga', 'Dreapta'].map(position => slot('banc-' + position, engineEntries[id].name + ' · ' + position, id, { position })) : [];
  if (paired.length) return paired;
  if (id === 'chiulasa') return [slot('capac-chiulasa', 'Capac culbutori', 'capac_culbutori'), slot('distributie-chiulasa', 'Distribuție variabilă', 'distributie')];
  if (id === 'bloc_motor') return [slot('baie-bloc', 'Baie ulei', 'baie_ulei'), slot('set-piston', 'Piston cu bielă', id, { engineRole: 'piston-set' })];
  return [];
}

export const annexEquipment = {
  turbosuflanta: ['actuator_turbina', 'supapa_turbo'],
  galerie_admisie: ['actuator_admisie', 'clapete_admisie', 'disa', 'intercooler_integrat'],
};
export function turboEquipmentSlots() {
  return annexEquipment.turbosuflanta.map(id => slot('dotare-' + id, engineEntries[id].name, id));
}
