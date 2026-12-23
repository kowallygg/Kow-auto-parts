import { codesOf } from './inventory.js';

export function cleanCodes(record) {
  if (Array.isArray(record)) return record.map(cleanCodes);
  if (!record || typeof record !== 'object') return record;
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [
    key, Array.isArray(value) && /codes$/i.test(key) && value.every(item => typeof item === 'string') ? codesOf(value) : cleanCodes(value),
  ]));
}
