import { yearLabel } from './years.js';

export function vehicleCompatibilityLabel(pair) {
  const name = [pair?.make, pair?.model].filter(Boolean).join(' ');
  const years = yearLabel(Array.isArray(pair?.years) ? pair.years : []);
  return name && years ? name + ' (' + years + ')' : name;
}

export function vehicleCompatibilityPairs(part) {
  return [part, part.baraFata, part.bodywork].flatMap(source =>
    Array.isArray(source?.compatibilities) ? source.compatibilities.filter(Boolean) : []);
}
