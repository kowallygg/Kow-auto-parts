export const doorPositions = ['Stânga față', 'Dreapta față', 'Stânga spate', 'Dreapta spate'];

export function doorPosition(value) {
  const values = Array.isArray(value) ? value : [value];
  const positions = values.map(item => {
    const words = String(item || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().split(/\s+/).sort().join(' ');
    return { 'fata stanga': doorPositions[0], 'dreapta fata': doorPositions[1],
      'spate stanga': doorPositions[2], 'dreapta spate': doorPositions[3] }[words];
  }).filter(Boolean);
  return new Set(positions).size === 1 ? positions[0] : undefined;
}

export const compatibilityPositions = (physical, values = []) =>
  [...new Set([doorPosition(physical), ...(values || []).map(doorPosition)].filter(Boolean))];

export const matchesPosition = (part, position) => {
  const values = Array.isArray(part.position) ? part.position : [part.position];
  return !position || values.some(value => doorPosition(value) === position) ||
    compatibilityPositions(undefined, part.positionCompatibility).includes(position);
};

const copyKeys = ['codes', 'producerCodes', 'flags', 'attributes', 'components', 'photos', 'details', 'speakerModel', 'quantity', 'positions'];
const copyable = item => Object.fromEntries(copyKeys.filter(key => item[key] !== undefined).map(key => [key, item[key]]));
const populated = value => Array.isArray(value) ? value.some(populated)
  : value && typeof value === 'object' ? Object.values(value).some(populated) : Boolean(value);
export const hasHandleDetails = item => Object.values(copyable(item)).some(populated);

function cloneAccessory(item, newId) {
  return { ...copyable(item), id: newId(), group: item.group, name: item.name, position: item.position, when: item.when,
    ...(item.components ? { components: item.components.map(child => cloneAccessory(child, newId)) } : {}) };
}

export function linkHandlePositions(items, sourceId, targetPosition, enabled, newId) {
  const source = items.find(item => item.id === sourceId);
  const own = doorPosition(source?.slot);
  if (!own || own === targetPosition) return items;
  const edit = (values, position) => enabled ? [...new Set([...values, position])] : values.filter(value => value !== position);
  return items.map(item => {
    const physical = doorPosition(item.slot);
    if (item.id === sourceId) return { ...item, positionCompatibility: edit(compatibilityPositions(own, item.positionCompatibility), targetPosition) };
    if (physical !== targetPosition) return item;
    if (!enabled) return { ...item, positionCompatibility: edit(compatibilityPositions(physical, item.positionCompatibility), own) };
    const copied = hasHandleDetails(source) ? {
      ...Object.fromEntries(copyKeys.map(key => [key, undefined])),
      ...JSON.parse(JSON.stringify(copyable(source))),
      ...(source.components ? { components: source.components.map(child => cloneAccessory(child, newId)) } : {}),
    } : {};
    return { ...item, ...copied, positionCompatibility: edit(compatibilityPositions(physical, item.positionCompatibility), own) };
  });
}
