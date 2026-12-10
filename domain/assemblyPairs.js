import { doorPosition } from './positionCompatibility.js';
import { identity } from './inventory.js';

const opposites = {
  'Stânga': 'Dreapta', 'Dreapta': 'Stânga',
  'Stânga față': 'Dreapta față', 'Dreapta față': 'Stânga față',
  'Stânga spate': 'Dreapta spate', 'Dreapta spate': 'Stânga spate',
};

const physicalPosition = position => doorPosition(position) || position;

export function freeOppositeSlot(source, slots, items) {
  const opposite = opposites[physicalPosition(source.position)];
  if (!opposite || !source.subcategory) return undefined;
  const matches = slots.filter(slot => slot.id !== source.id && slot.subcategory === source.subcategory &&
    slot.pair === source.pair && physicalPosition(slot.position) === opposite);
  if (matches.length !== 1) return undefined;
  return items.some(item => item.assemblySlot === matches[0].id && Number(item.quantity ?? 1) > 0) ? undefined : matches[0];
}

const mechanical = [
  'carMake', 'carModel', 'year', 'compatibleYears', 'compatibilities', 'engine', 'engineCode',
  'transmissionType', 'transmissionCode', 'axlePosition', 'color', 'colorCode', 'condition', 'verification',
  'assemblyStatus', 'positionCompatibility', 'manufacturer', 'type', 'facelift',
];
const configuration = ['id', 'schemaVersion', 'state', 'type', 'pdcTotal', 'flagConditions', 'fields', 'flags', 'customSlots', 'activeSlots'];
const accessoryFields = ['name', 'group', 'when', 'slot', 'position', 'positionCompatibility', 'type',
  'manufacturer', 'condition', 'fields', 'attributes', 'flags', 'quantity', 'components'];
const pick = (source, keys) => Object.fromEntries(keys.filter(key => source[key] !== undefined)
  .map(key => [key, structuredCopy(source[key])]));
const privateLabel = /defect|oem|\bcod\b|\bqr\b|fotograf|preț|cost|locați|istoric|\bset complet\b/i;

function structuredCopy(value) {
  if (Array.isArray(value)) return value.map(structuredCopy);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, structuredCopy(item)]));
}

export function pairedComponent(part, slot, defectLabels = [], newId = identity) {
  const sourcePosition = opposites[physicalPosition(slot.position)];
  const adjust = value => {
    if (Array.isArray(value)) return value.map(adjust);
    const position = physicalPosition(value);
    if (position === sourcePosition) return slot.position;
    if (position === physicalPosition(slot.position)) return sourcePosition;
    return value;
  };
  const strip = entries => Object.fromEntries(Object.entries(entries || {}).filter(([key]) =>
    !privateLabel.test(key) && !defectLabels.includes(key)));
  const copyConfiguration = (source, fields) => {
    const copy = pick(source, fields);
    for (const key of ['fields', 'attributes', 'flags']) if (copy[key]) copy[key] = strip(copy[key]);
    for (const key of ['position', 'positionCompatibility', 'slot']) if (copy[key]) copy[key] = adjust(copy[key]);
    if (source.components) copy.components = source.components.filter(item =>
      !defectLabels.includes(item.name) && !defectLabels.includes(item.group)).map(item =>
      ({ ...copyConfiguration(item, accessoryFields), id: newId() }));
    return copy;
  };
  return {
    ...pick(part, mechanical),
    category: part.category, categoryName: part.categoryName, subcategory: slot.subcategory, subcategoryName: part.subcategoryName,
    partName: slot.name, position: slot.position, positionCompatibility: adjust(part.positionCompatibility),
    id: newId(), quantity: 1,
    ...(part.bodywork ? { bodywork: copyConfiguration(part.bodywork, configuration) } : {}),
    ...(part.baraFata ? { baraFata: copyConfiguration(part.baraFata, configuration) } : {}),
  };
}
