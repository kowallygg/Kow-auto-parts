import { fold } from './inventory.js';

export function findSuggestions(entries, query, limit = 6) {
  const needle = fold(query);
  const seen = new Set();
  return entries
    .filter(item => item !== undefined && item !== null)
    .map(item => typeof item === 'object' ? item : { value: String(item) })
    .filter(item => {
      const key = JSON.stringify([fold(item.value), fold(item.label)]);
      if (!item.value || seen.has(key)) return false;
      seen.add(key);
      return fold(item.value).includes(needle) || fold(item.label).includes(needle);
    }).slice(0, limit);
}
