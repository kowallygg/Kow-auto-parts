import AsyncStorage from '@react-native-async-storage/async-storage';
import { fold } from '../domain/inventory';

export async function readCatalog(key) {
  return JSON.parse(await AsyncStorage.getItem(`@kow_catalog_${key}`) || '[]');
}

const queues = new Map();
export function remember(key, value, label = '') {
  const clean = String(value).trim();
  const next = (queues.get(key) || Promise.resolve()).then(async () => {
    const entries = await readCatalog(key);
    if (!clean || entries.some(item => fold(item.value) === fold(clean) && fold(item.label) === fold(label))) return entries;
    const updated = [...entries, { value: clean, label }];
    await AsyncStorage.setItem(`@kow_catalog_${key}`, JSON.stringify(updated));
    return updated;
  });
  const queued = next.catch(() => {});
  queues.set(key, queued);
  queued.then(() => { if (queues.get(key) === queued) queues.delete(key); });
  return next;
}
