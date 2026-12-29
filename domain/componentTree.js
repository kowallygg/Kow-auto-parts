export const flattenComponents = items => (Array.isArray(items) ? items : []).flatMap(item =>
  item && typeof item === 'object' ? [item, ...flattenComponents(item.components)] : []);

export function findComponent(items, id, parent = null) {
  for (const item of items || []) {
    if (item.id === id) return { item, parent };
    const nested = findComponent(item.components, id, item.id);
    if (nested) return nested;
  }
  return null;
}

export const removeComponent = (items, id) => (items || []).filter(item => item.id !== id).map(item =>
  item.components ? { ...item, components: removeComponent(item.components, id) } : item);

export function restoreComponent(items, component, parent) {
  if (!parent) return [...items.filter(item => item.id !== component.id), component];
  return items.map(item => item.id === parent
    ? { ...item, components: restoreComponent(item.components || [], component) }
    : item.components ? { ...item, components: restoreComponent(item.components, component, parent) } : item);
}

export const availableSlots = items => [...new Set((items || []).filter(item => item.slot).map(item => item.slot))];
