import { engineEntries, engineGroups } from './engineCatalog.js';

const split = value => value.split('|');
const group = (title, items) => ({ title, items });
const distribution = split('Ansamblu distribuție|Capace distribuție|Întinzător distribuție|Ansamblu VANOS|Variatoare axe cu came VANOS/VVT|Electrovalve VANOS/VVT|Motor Valvetronic|Ax excentric Valvetronic|Actuatoare Audi Valvelift');
const oilPump = name => ({ name, flags: ['Conține sorb'] });
const timingCover = { name: 'Capace distribuție', fields: [{ key: 'position', label: 'Poziție' }] };
const content = ['Conține capac culbutori', 'Conține baie ulei'];
export const turboModes = ['Single Turbo', 'BiTurbo', 'TriTurbo', 'QuadTurbo'];
const annex = {
  alternator: 'Alternator|Fulie',
  compresor_ac: 'Compresor|Fulie|Ambreiaj electromagnetic|Electrovalvă',
  pompa_injectie: 'Pompă|Regulator debit|Regulator presiune',
  rampa_injectoare: 'Rampă|Senzor presiune|Regulator presiune',
  galerie_admisie: 'Galerie|Clapete|Actuator|Intercooler integrat|Senzori|DISA',
  carcasa_filtru_ulei: 'Carcasă|Răcitor ulei motor|Răcitor ulei cutie|Capac filtru|Senzori',
  pompa_apa: 'Pompă|Fulie|Termostat|Actuator',
  pompa_servo: 'Pompă|Fulie|Rezervor atașat',
  egr: 'Supapă EGR|Răcitor EGR|Actuator bypass',
  suporturi_motor: 'Suport|Tampon',
};
const definition = {
  motor_complet: { noStatus: true, attributes: content },
  motor_gol: { noStatus: true, attributes: content },
  bloc_motor: {
    fields: [{ name: 'Cilindree', catalog: true, options: [] }, { name: 'Putere (CP/kW)', catalog: true, options: [] }],
    groups: [group('Bloc și anexe', [
      'Bloc motor', 'Vibrochen', 'Piston', 'Bielă', 'Capac lagăre vibrochen',
      'Bedplate', 'Arbori de echilibrare', oilPump('Pompă ulei cu balansieri'), timingCover,
      'Ansamblu distribuție', oilPump('Pompă ulei'),
    ])], extras: true,
  },
  chiulasa: {
    attributes: ['Motor V', 'Conține bujii incandescente'],
    groups: [group('Chiulasă și anexe', [
      ...split('Chiulasă|Ax cu came admisie|Ax cu came evacuare|Semichiulasă cu axe|Capace lagăre axe|Supape admisie|Supape evacuare|Arcuri supape|Tacheți|Culbutori|Ax culbutori|Pinioane axe cu came'),
      ...distribution.filter(name => !['Ansamblu distribuție', 'Capace distribuție'].includes(name)), timingCover, 'Suport injectoare',
    ])], extras: true,
  },
  baie_ulei: {
    attributes: ['Din două bucăți'],
    fields: [{ name: 'Tracțiune', options: ['Față', 'Spate', '4x4'] }],
    groups: [group('Dotări', ['Senzor nivel ulei'])],
  },
  capac_culbutori: { attributes: ['Motor V', 'Conține bușon ulei'], noStatus: true },
  distributie: { groups: [group('Distribuție și anexe', distribution.map(name => name === timingCover.name ? timingCover : name))], extras: true },
  turbosuflanta: { noStatus: true, fields: [{ name: 'Configurație turbo', options: turboModes }] },
  ...Object.fromEntries(Object.entries(annex).map(([id, names]) => [id, { groups: [group('Componente disponibile', split(names))] }])),
};

export const engineSchema = id => definition[id] ? { id, ...definition[id] } : undefined;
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
