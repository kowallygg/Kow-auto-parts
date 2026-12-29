import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { gcm } from '@noble/ciphers/aes';
import { sha256 } from '@noble/hashes/sha256';
import { pbkdf2 } from '@noble/hashes/pbkdf2';
import { migrateYardInventory } from './partLocation.js';

const maxArchive = 180 * 1024 * 1024;
const maxEntry = 48 * 1024 * 1024;
const maxEntries = 30000;
const json = value => strToU8(JSON.stringify(value));
const hex = data => Array.from(data, byte => byte.toString(16).padStart(2, '0')).join('');
const fromHex = (value, length) => {
  if (typeof value !== 'string' || value.length !== length * 2 || !/^[a-f0-9]+$/.test(value)) throw new Error('Antet criptat invalid.');
  return Uint8Array.from(value.match(/../g), byte => parseInt(byte, 16));
};
const photoPath = /^photos\/[1-9][0-9]*\.(jpg|jpeg|png|heic|heif|webp|gif)$/;
const permitted = /^(?:@kow_catalog_.+|@kow_caroserie_subcategorii(?:_.+)?|@kow_(?:lots|donor_cars|expenses|settings_public|form_schema|contacts|locations|qr_sessions|categories_admin))$/;
export const portableKey = key => permitted.test(key);
export const fileLimit = maxArchive;
const hash = data => hex(sha256(data));

function unpack(bytes, allowed) {
  if (!(bytes instanceof Uint8Array) || bytes.length > maxArchive) throw new Error('Arhiva depășește limita acceptată.');
  let size = 0;
  const seen = new Set();
  return unzipSync(bytes, { filter(entry) {
    if (!allowed(entry.name) || seen.has(entry.name) || seen.size >= maxEntries) throw new Error('Arhiva conține căi sau intrări invalide.');
    if (entry.compression !== 0 || entry.size !== entry.originalSize) throw new Error('Compresie ZIP incompatibilă cu formatul KOW v1.');
    seen.add(entry.name);
    size += entry.originalSize;
    if (size > maxArchive || entry.originalSize > (entry.name === 'encrypted.bin' ? maxArchive : maxEntry)) throw new Error('Dimensiune declarată invalidă în arhivă.');
    return true;
  } });
}

export function mapRecords(value, rewrite) {
  if (Array.isArray(value)) return value.map(item => mapRecords(item, rewrite));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapRecords(item, rewrite)]));
  return typeof value === 'string' ? rewrite(value) : value;
}

const mediaKeys = new Set(['photos', 'photo', 'photoUri', 'imageUri', 'receiptPhotos']);

export function mapMedia(value, rewrite, media = false) {
  if (Array.isArray(value)) return value.map(item => mapMedia(item, rewrite, media)).filter(item => !media || item !== '');
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) =>
    [key, mapMedia(item, rewrite, media || mediaKeys.has(key))]));
  return media && typeof value === 'string' ? rewrite(value) : value;
}

export function portablePhotos(value) {
  const paths = new Set();
  mapMedia(value, text => {
    if (/^file:\/\/[^\n]+\.(?:jpe?g|png|heic|heif|webp|gif)(?:$|\?)/i.test(text)) paths.add(text);
    return text;
  });
  return [...paths];
}

export function validateSnapshot(data) {
  if (data?.inventory?.version !== 1 || !data.settings || Array.isArray(data.settings)) throw new Error('Versiune de inventar incompatibilă.');
  for (const key of ['stock', 'drafts', 'sales', 'usedQr', 'archivedSales', 'archivedParts', 'trash']) {
    const rows = data.inventory[key];
    if (!Array.isArray(rows)) throw new Error('Colecție invalidă: ' + key);
    if (key !== 'usedQr' && rows.some(row => !row || typeof row !== 'object' || row.id == null)) throw new Error('Înregistrare fără identificator: ' + key);
  }
  if (Object.keys(data.settings).some(key => !portableKey(key))) throw new Error('Setări incompatibile în arhivă.');
  const byId = new Map(data.inventory.stock.map(row => [row.id, row]));
  if (byId.size !== data.inventory.stock.length) throw new Error('Identificatori de stoc duplicați.');
  for (const draft of data.inventory.drafts) if (draft.assemblyDraft && !byId.has(draft.id)) byId.set(draft.id, draft);
  for (const part of data.inventory.stock) {
    const seen = new Set([part.id]);
    for (let parent = part.assemblyParentId; parent; parent = byId.get(parent)?.assemblyParentId) {
      if (!byId.has(parent) && Number(part.quantity ?? 1) <= 0) break;
      if (!byId.has(parent) || seen.has(parent)) throw new Error('Relație de ansamblu invalidă.');
      seen.add(parent);
    }
  }
  return { ...data, inventory: migrateYardInventory(data.inventory) };
}

export function encodeBackup(data, photos, { password = '', salt, nonce, now = new Date(), includePhotos = true } = {}) {
  const payload = { 'data.json': json(validateSnapshot(data)), ...photos };
  const entries = Object.entries(payload);
  if (entries.length >= maxEntries || entries.some(([name, value]) => name !== 'data.json' && !photoPath.test(name) || value.length > maxEntry) ||
      entries.reduce((sum, [, value]) => sum + value.length, 0) > maxArchive - 1024 * 1024) throw new Error('Datele depășesc limitele arhivei KOW.');
  const manifest = { version: 1, date: now.toISOString(), includesPhotos: includePhotos, files: Object.fromEntries(
    Object.entries(payload).map(([name, content]) => [name, { size: content.length, sha256: hash(content) }])) };
  const bytes = zipSync({ 'manifest.json': json(manifest), ...payload }, { level: 0 });
  if (!password) return bytes;
  if (password.length < 8 || salt?.length !== 16 || nonce?.length !== 12) throw new Error('Parola trebuie să aibă cel puțin opt caractere.');
  const header = json({ version: 1, salt: hex(salt), nonce: hex(nonce) });
  const key = pbkdf2(sha256, password, salt, { c: 600000, dkLen: 32 });
  return zipSync({ 'encryption.json': header, 'encrypted.bin': gcm(key, nonce, header).encrypt(bytes) }, { level: 0 });
}

export function decodeBackup(bytes, password = '') {
  let files = unpack(bytes, name => ['encryption.json', 'encrypted.bin', 'manifest.json', 'data.json'].includes(name) || photoPath.test(name));
  if (files['encryption.json']) {
    if (!password || !files['encrypted.bin'] || Object.keys(files).length !== 2) throw new Error('Introdu parola arhivei.');
    const header = files['encryption.json'];
    const info = JSON.parse(strFromU8(header));
    if (info.version !== 1) throw new Error('Versiune de criptare incompatibilă.');
    const salt = fromHex(info.salt, 16);
    const nonce = fromHex(info.nonce, 12);
    const key = pbkdf2(sha256, password, salt, { c: 600000, dkLen: 32 });
    let content;
    try { content = gcm(key, nonce, header).decrypt(files['encrypted.bin']); }
    catch { throw new Error('Parolă greșită sau arhivă coruptă.'); }
    files = unpack(content, name => ['manifest.json', 'data.json'].includes(name) || photoPath.test(name));
  }
  if (!files['manifest.json'] || !files['data.json']) throw new Error('Manifest sau inventar lipsă.');
  const manifest = JSON.parse(strFromU8(files['manifest.json']));
  if (manifest.version !== 1 || !manifest.files || Object.keys(manifest.files).length !== Object.keys(files).length - 1) throw new Error('Manifest incompatibil.');
  for (const [name, data] of Object.entries(files)) {
    if (name === 'manifest.json') continue;
    if (manifest.files[name]?.size !== data.length || manifest.files[name]?.sha256 !== hash(data)) throw new Error('Integritate invalidă: ' + name);
  }
  const data = validateSnapshot(JSON.parse(strFromU8(files['data.json'])));
  mapMedia(data, text => {
    if (text.startsWith('kow-photo:') && !(photoPath.test(text.slice(10)) && files[text.slice(10)])) throw new Error('Referință foto lipsă.');
    return text;
  });
  return { manifest, data, photos: Object.fromEntries(Object.entries(files).filter(([name]) => photoPath.test(name))) };
}
