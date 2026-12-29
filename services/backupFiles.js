import { toByteArray, fromByteArray } from 'base64-js';
import { decodeBackup, encodeBackup, fileLimit, mapMedia, portableKey, portablePhotos } from '../domain/portableBackup';
import { identity } from '../domain/inventory';

export async function collectPortableSettings(storage) {
  const keys = (await storage.getAllKeys()).filter(portableKey);
  return Object.fromEntries((await storage.multiGet(keys)).map(([key, value]) => [key, JSON.parse(value)]));
}

const read = async (fs, uri) => {
  const info = await fs.getInfoAsync(uri);
  if (!info.exists || info.size > fileLimit) throw new Error('Fișierul lipsește sau depășește limita.');
  return toByteArray(await fs.readAsStringAsync(uri, { encoding: 'base64' }));
};
const write = (fs, uri, data) => fs.writeAsStringAsync(uri, fromByteArray(data), { encoding: 'base64' });
const room = async (fs, size) => {
  if (await fs.getFreeDiskStorageAsync() < size) throw new Error('Spațiu insuficient pentru această operațiune.');
};
const directory = fs => fs.documentDirectory + 'kow-backups/';

export async function makeBackup(data, { password, includePhotos, onProgress, cancelled, automatic = false }) {
  const fs = await import('expo-file-system');
  const references = new Map();
  const files = {};
  const paths = portablePhotos(data);
  const localPhotos = new Set(paths);
  let size = 0;
  if (includePhotos) {
    for (const [index, path] of paths.entries()) {
      if (cancelled()) throw new Error('Operațiune anulată.');
      const name = `photos/${index + 1}.${path.split('?')[0].split('.').at(-1).toLowerCase()}`;
      const info = await fs.getInfoAsync(path);
      if (!info.exists) throw new Error('Lipsește o fotografie din inventar: ' + path.split('/').at(-1));
      await room(fs, (size + (info.size || 0)) * 2);
      const bytes = await read(fs, path);
      size += bytes.byteLength;
      if (size > fileLimit / (password ? 2 : 1)) throw new Error('Fotografiile depășesc limita acestei arhive.');
      files[name] = bytes;
      references.set(path, 'kow-photo:' + name);
      onProgress(Math.round((index + 1) / paths.length * 80));
    }
  }
  const portable = mapMedia(data, text => references.get(text) ?? (localPhotos.has(text) ? '' : text));
  const options = { password, includePhotos };
  if (password) {
    const crypto = await import('expo-crypto');
    options.salt = await crypto.getRandomBytesAsync(16);
    options.nonce = await crypto.getRandomBytesAsync(12);
  }
  if (cancelled()) throw new Error('Operațiune anulată.');
  const bytes = encodeBackup(portable, files, options);
  await room(fs, bytes.length * 2);
  await fs.makeDirectoryAsync(directory(fs), { intermediates: true });
  const uri = directory(fs) + `${automatic ? 'AUTO-' : ''}KOW-${new Date().toISOString().replaceAll(':', '-')}-${identity()}.zip`;
  await write(fs, uri, bytes);
  onProgress(100);
  return uri;
}

export async function chooseBackup(password) {
  const picker = await import('expo-document-picker');
  const result = await picker.getDocumentAsync({ type: ['application/zip', 'application/octet-stream'], copyToCacheDirectory: true });
  if (result.canceled) return undefined;
  const fs = await import('expo-file-system');
  return decodeBackup(await read(fs, result.assets[0].uri), password);
}

export async function stageBackup(preview, onProgress, cancelled) {
  const fs = await import('expo-file-system');
  const entries = Object.entries(preview.photos);
  await room(fs, entries.reduce((sum, [, bytes]) => sum + bytes.length, 0) * 2 + 1024 * 1024);
  const target = fs.documentDirectory + 'kow-photos/restore-' + identity() + '/';
  await fs.makeDirectoryAsync(target, { intermediates: true });
  const cleanup = () => fs.deleteAsync(target, { idempotent: true });
  try {
    const files = new Map();
    for (const [index, [path, bytes]] of entries.entries()) {
      if (cancelled()) throw new Error('Operațiune anulată.');
      const uri = target + path.split('/').at(-1);
      await write(fs, uri, bytes);
      files.set('kow-photo:' + path, uri);
      onProgress(Math.round((index + 1) / entries.length * 90));
    }
    return { data: mapMedia(preview.data, text => files.get(text) || text), cleanup };
  } catch (error) {
    await cleanup().catch(() => {});
    throw error;
  }
}

export async function shareFile(uri) {
  const sharing = await import('expo-sharing');
  if (!await sharing.isAvailableAsync()) throw new Error('Distribuirea fișierelor nu este disponibilă.');
  await sharing.shareAsync(uri);
}

export async function verifyBackupFile(uri) {
  const fs = await import('expo-file-system');
  return decodeBackup(await read(fs, uri));
}
