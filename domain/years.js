export const yearOptions = Array.from({ length: 31 }, (_, index) => String(2030 - index));

export function compatibleYearsOf({ compatibleYears, compatibleFrom, compatibleTo } = {}) {
  if (Array.isArray(compatibleYears)) return compatibleYears;
  const endpoints = [compatibleFrom, compatibleTo].filter(Boolean).map(String);
  if (endpoints.length !== 2) return endpoints;
  const [from, to] = endpoints.map(Number);
  return [...new Set([endpoints[0], ...yearOptions.filter(year => Number(year) > from && Number(year) < to).reverse(), endpoints[1]])];
}

export function yearLabel(values) {
  const years = [...new Set(values.map(String))].sort((a, b) => Number(a) - Number(b));
  const groups = [];
  for (const year of years) {
    const last = groups.at(-1);
    if (last && Number(year) === Number(last.end) + 1) last.end = year;
    else groups.push({ start: year, end: year });
  }
  return groups.map(({ start, end }) => start === end ? start : `${start}–${end}`).join(', ');
}
