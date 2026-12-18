import AsyncStorage from '@react-native-async-storage/async-storage';
import { fold } from '../domain/inventory';

export async function readCatalog(key) {
  return JSON.parse(await AsyncStorage.getItem(`@kow_catalog_${key}`) || '[]');
}

const queues = new Map();
export function remember(key, value, label = '') {
  return rememberMany(key, [{ value, label }]);
}

export function rememberMany(key, values) {
  const next = (queues.get(key) || Promise.resolve()).then(async () => {
    const entries = await readCatalog(key);
    const id = item => JSON.stringify([fold(item.value), fold(item.label)]);
    const seen = new Set(entries.map(id));
    const updated = [...entries];
    for (const item of values) {
      const entry = { value: String(item.value ?? '').trim(), label: String(item.label ?? '').trim() };
      if (!entry.value || seen.has(id(entry))) continue;
      seen.add(id(entry));
      updated.push(entry);
    }
    if (updated.length !== entries.length) await AsyncStorage.setItem(`@kow_catalog_${key}`, JSON.stringify(updated));
    return updated;
  });
  const queued = next.catch(() => {});
  queues.set(key, queued);
  queued.then(() => { if (queues.get(key) === queued) queues.delete(key); });
  return next;
}
