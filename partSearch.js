import { vehicleCompatibilityLabel, vehicleCompatibilityPairs } from './domain/vehicleCompatibility.js';
import { hayonTypes } from './config/hayon.js';
import { trimSubcategory } from './config/categories.js';
import { canonicalQr } from './domain/qr.js';
import { compatibilityPositions } from './domain/positionCompatibility.js';
import { assemblyStatusLabels, assemblyStatuses } from './domain/assembly.js';
import { bodyworkDetails, enabledLabels } from './domain/bodywork.js';
import { codesOf, componentLabel, availableComponents, fold, normalizeQr, validQr } from './domain/inventory.js';

const normalizeText = fold;
const compactCode = value => fold(value).replace(/[\s-]/g, '');

const labels = {
  oemCode: 'Cod OEM', oemCodes: 'Cod OEM', producerCode: 'Cod producător', producerCodes: 'Cod producător',
  engineCode: 'Cod motor', compatibleEngineCodes: 'Cod motor compatibil', transmissionCode: 'Cod cutie', colorCode: 'Cod vopsea', qrCode: 'Cod QR',
  manufacturerCode: 'Cod producător', manufacturerCodes: 'Cod producător',
};

function getPartCodeMatches(part) {
  const matches = [];
  const add = (value, label, component) => {
    if (!value || matches.some(item => item.value === value && item.label === label && item.component === component)) return;
    matches.push({ value, label, component });
  };
  for (const [key, label] of Object.entries(labels)) {
    if (key === 'qrCode') add(part[key] || (part.assemblyParentId ? '' : part.id), label);
    else codesOf(part[key] || part.baraFata?.[key]).forEach(value => add(value, label));
  }
  const components = availableComponents(part);
  components.forEach(item => {
    codesOf(item.codes).forEach(value => add(value, 'Cod componentă', componentLabel(item)));
    codesOf(item.producerCodes).forEach(value => add(value, 'Cod producător', componentLabel(item)));
  });
  return matches;
}

export function codeEntries(parts) {
  return parts.flatMap(part => getPartCodeMatches(part)
    .filter(item => ['Cod OEM', 'Cod producător', 'Cod componentă'].includes(item.label))
    .map(item => ({ value: item.value, label: item.component ? `${part.partName} · ${item.component}` : part.partName })));
}

function normalizedOffsets(text, compact) {
  let offset = 0;
  let normalized = '';
  const offsets = [];
  for (const char of String(text)) {
    const next = char.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    for (const unit of next.split('')) {
      if (compact && /[\s-]/.test(unit)) continue;
      normalized += unit;
      offsets.push([offset, offset + char.length]);
    }
    if (!next && offsets.length) offsets.at(-1)[1] = offset + char.length;
    offset += char.length;
  }
  return { normalized, offsets };
}

export function matchRanges(value, query, compact = false) {
  const needle = compact ? compactCode(query) : fold(query);
  if (!needle) return [];
  const { normalized, offsets } = normalizedOffsets(value, compact);
  const ranges = [];
  for (let index = normalized.indexOf(needle); index !== -1; index = normalized.indexOf(needle, index + needle.length)) {
    ranges.push([offsets[index][0], offsets[index + needle.length - 1][1]]);
  }
  return ranges;
}

const searchableFields = {
  km: 'KM',
  partName: 'Denumire piesă', carMake: 'Marcă', carModel: 'Model', engine: 'Motorizare',
  bodyworkType: 'Tip constructiv', year: 'An fabricație', category: 'Categorie', categoryName: 'Categorie', subcategoryName: 'Subcategorie', position: 'Poziție',
  transmissionType: 'Tip transmisie', wheelType: 'Tip roată', tireSize: 'Dimensiune anvelopă', location: 'Locație',
  car: 'Mașină', diameter: 'Diametru', rimWidth: 'Lățime jantă', offset: 'ET', pcd: 'PCD', axlePosition: 'Punte',
  color: 'Culoare', speakerModel: 'Marcă / model difuzor',
};

export function getPartSearchMatches(part, query) {
  const normalized = fold(query);
  if (!normalized) return [];
  const matches = [];
  const add = (label, rawValue, { component, code = false, includeLabel = false, exact = false } = {}) => {
    const value = Array.isArray(rawValue) ? rawValue.filter(item => typeof item === 'string' || typeof item === 'number').join(', ')
      : typeof rawValue === 'string' || typeof rawValue === 'number' ? String(rawValue) : '';
    if (!value || exact && fold(value) !== normalized) return;
    let ranges = matchRanges(value, query);
    if (!ranges.length && code) ranges = matchRanges(value, query, true);
    const labelRanges = includeLabel ? matchRanges(label, query) : [];
    if ((!ranges.length && !labelRanges.length) ||
      matches.some(item => item.label === label && item.value === value && item.component === component)) return;
    matches.push({ label, value, ranges, labelRanges, ...(component ? { component } : {}) });
  };
  getPartCodeMatches(part).forEach(({ label, value, component }) => add(label, value, { code: true, component }));
  if (part.qrCode && part.id && part.id !== part.qrCode) add('Identificator', part.id);
  Object.entries(searchableFields).forEach(([key, label]) => add(label, part[key] || part.baraFata?.[key]));
  const vehicle = [part.carMake || part.baraFata?.carMake, part.carModel || part.baraFata?.carModel].filter(Boolean).join(' ');
  if (vehicle.includes(' ') && !matches.some(item => ['Marcă', 'Model'].includes(item.label))) add('Vehicul', vehicle);
  add('Tip bară', part.baraFata?.bumperType === 'Alt tip' ? part.baraFata.customBumperType || 'Alt tip' : part.baraFata?.bumperType);
  compatibilityPositions(undefined, part.positionCompatibility).forEach(value => add('Compatibil și cu', value));
  for (const item of availableComponents(part)) {
    const component = componentLabel(item);
    add('Accesoriu', component);
    compatibilityPositions(undefined, item.positionCompatibility).forEach(value => add('Compatibil și cu', value, { component }));
    add('Marcă / model difuzor', item.speakerModel, { component });
    enabledLabels({ ...item.flags, ...item.attributes }).forEach(value => add('Caracteristică', value, { component }));
  }
  enabledLabels(part.accessoryAttributes).forEach(value => add('Caracteristică', value));
  if (canonicalQr(part.qrCode) && canonicalQr(part.qrCode) === canonicalQr(query)) add('Cod QR', query, { code: true });
  if (trimSubcategory({ id: part.subcategory, name: part.subcategoryName })) add('Subcategorie', 'Alte elemente caroserie');
  Object.values(part.customFields || {}).forEach(value => add('Rubrică personalizată', value));
  add('Tip Portbagaj / Hayon', hayonTypes[part.hayonType]?.name);
  bodyworkDetails(part.bodywork).forEach(([label, value]) => add(label, value, { includeLabel: true }));
  for (const pair of vehicleCompatibilityPairs(part)) {
    add('Compatibilitate', vehicleCompatibilityLabel(pair));
    for (const year of Array.isArray(pair.years) ? pair.years : []) {
      add('Compatibilitate', [pair.make, pair.model, year].filter(Boolean).join(' '));
    }
  }
  for (const status of assemblyStatusLabels(part)) {
    add('Stare ansamblu', status, { exact: assemblyStatuses.some(value => fold(value) === normalized) });
  }
  return matches;
}

export const matchesPart = (part, query) => !fold(query) || getPartSearchMatches(part, query).length > 0;
export const codeSuggestions = (parts, query) => {
  const q = compactCode(query);
  return q ? [...new Set(codeEntries(parts).map(item => item.value))].filter(value => compactCode(value).includes(q)).slice(0, 6) : [];
};
export { normalizeText, normalizeQr, validQr };
