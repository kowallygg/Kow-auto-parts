import * as FileSystem from 'expo-file-system';
import { identity } from '../domain/inventory';

export async function persistLegacyPhotos(record, cache = new Map()) {
  if (!record || !FileSystem.documentDirectory) return record;
  const persist = async uri => {
    if (typeof uri !== 'string' || !uri.startsWith('file://') || !/\/(cache|Caches)\//i.test(uri)) return uri;
    if (!cache.has(uri)) cache.set(uri, (async () => {
      try {
        if (!(await FileSystem.getInfoAsync(uri)).exists) return uri;
        const directory = `${FileSystem.documentDirectory}kow-photos/`;
        await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
        const extension = uri.match(/\.(jpe?g|png|heic|heif|webp|gif)$/i)?.[1] || 'jpg';
        const to = `${directory}${identity()}.${extension}`;
        await FileSystem.copyAsync({ from: uri, to });
        return to;
      } catch {
        return uri;
      }
    })());
    return cache.get(uri);
  };
  if (Array.isArray(record)) {
    const next = await Promise.all(record.map(item => persistLegacyPhotos(item, cache)));
    return next.every((item, index) => item === record[index]) ? record : next;
  }
  if (typeof record !== 'object') return record;
  const entries = await Promise.all(Object.entries(record).map(async ([key, value]) => {
    if (key !== 'photos' || !Array.isArray(value)) return [key, await persistLegacyPhotos(value, cache)];
    const next = await Promise.all(value.map(persist));
    return [key, next.every((uri, index) => uri === value[index]) ? value : next];
  }));
  return entries.every(([key, value]) => value === record[key]) ? record : Object.fromEntries(entries);
}
