import { assemblyStatusLabels, assemblyStatuses } from './domain/assembly.js';
import { bodyworkDetails, enabledLabels } from './domain/bodywork.js';
import { codesOf, componentLabel, availableComponents, fold, normalizeQr, validQr } from './domain/inventory.js';

const normalizeText = fold;
const compactCode = value => fold(value).replace(/[\s-]/g, '');

const labels = {
  oemCode: 'Cod OEM', oemCodes: 'Cod OEM', producerCode: 'Cod producător', producerCodes: 'Cod producător',
  engineCode: 'Cod motor', transmissionCode: 'Cod cutie', colorCode: 'Cod vopsea', qrCode: 'Cod QR',
  manufacturerCode: 'Cod producător', manufacturerCodes: 'Cod producător',
};

function getPartCodeMatches(part) {
  const matches = [];
  const add = (value, label, component) => {
    if (!value || matches.some(item => item.value === value && item.label === label && item.component === component)) return;
    matches.push({ value, label, component });
  };
  for (const [key, label] of Object.entries(labels)) {
    if (key === 'qrCode') add(part[key] || part.id, label);
    else codesOf(part[key] || part.baraFata?.[key]).forEach(value => add(value, label));
  }
  const components = availableComponents(part);
  components.forEach(item => codesOf(item.codes).forEach(value => add(value, 'Cod componentă', componentLabel(item))));
  return matches;
}

export function codeEntries(parts) {
  return parts.flatMap(part => getPartCodeMatches(part)
    .filter(item => ['Cod OEM', 'Cod producător', 'Cod componentă'].includes(item.label))
    .map(item => ({ value: item.value, label: item.component ? `${part.partName} · ${item.component}` : part.partName })));
}

export const getPartSearchMatches = (part, query) => {
  const normalized = fold(query);
  if (!normalized) return [];
  return getPartCodeMatches(part).filter(item => fold(item.value).includes(normalized) ||
    (compactCode(normalized) && compactCode(item.value).includes(compactCode(normalized))));
};
export const matchesPart = (part, query) => {
  const statusQuery = assemblyStatuses.find(status => fold(status) === fold(query));
  const statuses = assemblyStatusLabels(part);
  if (statusQuery && statuses.includes(statusQuery)) return true;
  const values = ['partName', 'id', 'carMake', 'carModel', 'engine', 'year', 'category', 'subcategoryName', 'position',
    'transmissionType', 'wheelType', 'tireSize', 'location', 'car', 'diameter', 'rimWidth', 'offset', 'pcd', 'axlePosition', 'color'];
  const names = availableComponents(part).flatMap(item => [componentLabel(item), ...enabledLabels(item.attributes)]);
  names.push(...bodyworkDetails(part.bodywork).flat(), ...enabledLabels(part.accessoryAttributes));
  if (!statusQuery) names.push(...statuses);
  names.push(...(part.compatibilities || []).map(item => `${item.make || ''} ${item.model || ''}`));
  return fold([...values.map(key => part[key]), ...names].filter(Boolean).join(' ')).includes(fold(query)) || getPartSearchMatches(part, query).length > 0;
};
export const codeSuggestions = (parts, query) => {
  const q = compactCode(query);
  return q ? [...new Set(codeEntries(parts).map(item => item.value))].filter(value => compactCode(value).includes(q)).slice(0, 6) : [];
};
export { normalizeText, normalizeQr, validQr };
