export function isEquipmentActive(item, data) {
  if (item.slot && Array.isArray(data.activeSlots) && !data.activeSlots.includes(item.slot)) return false;
  const rule = item.when;
  if (!rule) return true;
  if (rule.flag) return data.flags?.[rule.flag] === true;
  const value = data.fields?.[rule.field];
  return rule.values ? rule.values.includes(value) : value === rule.value;
}

export const bodyworkEquipment = data => data?.state === 'Goală' ? [] :
  (data?.components || []).filter(item => isEquipmentActive(item, data));

export function enabledLabels(flags) {
  return Object.entries(flags || {}).filter(([, enabled]) => enabled === true).map(([label]) => label);
}

export function bodyworkDetails(data) {
  if (!data) return [];
  const visible = enabledLabels(data.flags).filter(label => !data.flagConditions?.[label] ||
    isEquipmentActive({ when: data.flagConditions[label] }, data));
  return [
    ...Object.entries(data.fields || {}).filter(([, value]) => value),
    ...visible.map(label => [label, 'Da']),
    ...(data.years?.length ? [['Ani compatibili', data.years.join(', ')]] : []),
    ...(data.compatibilities || []).filter(item => item.make && item.model).map(item => ['Compatibilitate', `${item.make} ${item.model}`]),
  ];
}

export function editableBodywork(part) {
  const saved = part.bodywork;
  const unit = part.units?.[0];
  if (!unit) return saved || (part.components?.length ? { id: part.subcategory, schemaVersion: 1, components: part.components } : undefined);
  const base = saved || { id: part.subcategory, schemaVersion: 1 };
  const inactive = (base.components || []).filter(item => !(unit.soldAccessoryIds || []).includes(item.id) &&
    (base.state === 'Goală' || !isEquipmentActive(item, base)));
  return { ...base, state: unit.manualAssemblyStatus || base.state, components: [...unit.components, ...inactive.filter(item => !unit.components.some(component => component.id === item.id))] };
}
