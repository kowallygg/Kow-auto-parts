export const pdcName = 'Senzori parcare PDC';
export const isPdc = item => (item.group || item.name) === pdcName;
export const groupQuantity = item => item.positions?.length || Number(item.quantity ?? 1);

export function validatePdc(components, rawTotal) {
  const groups = components.filter(isPdc);
  if (!groups.length) return '';
  const total = Number(rawTotal ?? groups.reduce((sum, item) => sum + groupQuantity(item), 0));
  const positions = groups.flatMap(item => item.positions || []);
  if (!Number.isSafeInteger(total) || total < 1) return 'Introdu un total PDC întreg, mai mare decât zero.';
  if (positions.some(position => !Number.isInteger(position) || position < 1 || position > total) ||
      new Set(positions).size !== positions.length) return 'Pozițiile PDC trebuie să fie unice și în intervalul totalului.';
  if (groups.some(group => !Number.isInteger(groupQuantity(group)) || groupQuantity(group) < 1) ||
      groups.reduce((sum, item) => sum + groupQuantity(item), 0) > total) return 'Verifică numărul de senzori din fiecare grup PDC.';
  return '';
}
