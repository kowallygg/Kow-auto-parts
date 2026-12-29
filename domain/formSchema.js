export const fieldTypes = ['text', 'number', 'checkbox', 'select', 'multiselect'];
export const fieldsFor = (schema, category, subcategory) => schema.filter(field =>
  !field.archived && field.category === category && (!field.subcategory || field.subcategory === subcategory));

export function validateCustomFields(fields, values = {}, previous = {}) {
  for (const field of fields) {
    const value = values[field.id];
    const empty = value == null || value === '' || Array.isArray(value) && !value.length;
    if (empty && field.required) return field.label + ' este obligatoriu.';
    if (empty || Object.is(value, previous[field.id])) continue;
    if (field.type === 'number' && !Number.isFinite(Number(String(value).replace(',', '.')))) return field.label + ' trebuie să fie numeric.';
    if (field.type === 'checkbox' && typeof value !== 'boolean') return field.label + ' este invalid.';
    if (field.type === 'select' && !field.options.includes(value) ||
        field.type === 'multiselect' && (!Array.isArray(value) || value.some(item => !field.options.includes(item)))) {
      return field.label + ' conține o opțiune indisponibilă.';
    }
  }
  return '';
}
