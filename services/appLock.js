import { pbkdf2 } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha256';

const configuration = 'kow-app-lock-v1';
const hex = data => Array.from(data, byte => byte.toString(16).padStart(2, '0')).join('');
const bytes = value => Uint8Array.from(value.match(/../g), byte => parseInt(byte, 16));
const digest = (value, salt) => hex(pbkdf2(sha256, value, bytes(salt), { c: 120000, dkLen: 32 }));

export async function readLock() {
  const store = await import('expo-secure-store');
  const raw = await store.getItemAsync(configuration);
  return raw ? JSON.parse(raw) : null;
}

async function writeLock(value) {
  const store = await import('expo-secure-store');
  if (value) await store.setItemAsync(configuration, JSON.stringify(value));
  else await store.deleteItemAsync(configuration);
}

export async function configureLock(pin, minutes, biometrics) {
  if (!/^\d{6,12}$/.test(pin) || !Number.isInteger(minutes) || minutes < 1 || minutes > 60) throw new Error('Introdu un PIN de 6–12 cifre și un interval de 1–60 de minute.');
  const crypto = await import('expo-crypto');
  const salt = hex(await crypto.getRandomBytesAsync(16));
  const recovery = hex(await crypto.getRandomBytesAsync(16));
  const settings = { salt, pin: digest(pin, salt), recovery: digest(recovery, salt), minutes, biometrics, attempts: 0, until: 0 };
  await writeLock(settings);
  return { settings, recovery };
}

export async function unlockLock(input, recovery = false) {
  const settings = await readLock();
  if (!settings) return null;
  if (settings.until > Date.now()) throw new Error('Prea multe încercări. Așteaptă înainte să reîncerci.');
  if (digest(input, settings.salt) !== settings[recovery ? 'recovery' : 'pin']) {
    const attempts = (settings.attempts || 0) + 1;
    await writeLock({ ...settings, attempts, until: attempts >= 5 ? Date.now() + Math.min(300000, 15000 * (attempts - 4)) : 0 });
    throw new Error(recovery ? 'Cod de recuperare incorect.' : 'PIN incorect.');
  }
  if (recovery) { await writeLock(null); return null; }
  const next = { ...settings, attempts: 0, until: 0 };
  await writeLock(next);
  return next;
}

export async function disableLock(pin) {
  await unlockLock(pin);
  await writeLock(null);
}

export async function authenticateBiometric() {
  const biometric = await import('expo-local-authentication');
  if (!await biometric.hasHardwareAsync() || !await biometric.isEnrolledAsync()) throw new Error('Biometria nu este configurată pe acest dispozitiv.');
  const result = await biometric.authenticateAsync({ promptMessage: 'Deblochează KOW AUTO PARTS', disableDeviceFallback: true, fallbackLabel: '' });
  return result.success;
}
