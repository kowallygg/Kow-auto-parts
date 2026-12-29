import { makeBackup } from './backupFiles';

export async function dueAutomaticBackup(policy, readSnapshot, savePolicy, now = new Date()) {
  if (!policy?.enabled) return;
  const stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
  const [hours, minutes] = (policy.time || '23:00').split(':').map(Number);
  if (policy.lastDay === stamp || now.getTime() - Date.parse(policy.lastAttempt) < 60 * 60 * 1000 || now.getHours() * 60 + now.getMinutes() < hours * 60 + minutes) return;
  if (policy.wifi) {
    const network = await import('expo-network');
    const status = await network.getNetworkStateAsync();
    if (status.type !== network.NetworkStateType.WIFI || !status.isConnected) return;
  }
  try {
    const uri = await makeBackup(await readSnapshot(), {
      includePhotos: true, onProgress() {}, cancelled: () => false, automatic: true,
    });
    const fs = await import('expo-file-system');
    const dir = fs.documentDirectory + 'kow-backups/';
    const files = (await fs.readDirectoryAsync(dir)).filter(name => /^AUTO-KOW-/.test(name)).sort().reverse();
    for (const name of files.slice(policy.retention || 7)) await fs.deleteAsync(dir + name, { idempotent: true });
    await savePolicy({ ...policy, lastDay: stamp, lastAttempt: now.toISOString(), lastSuccess: now.toISOString(), lastError: '', latest: uri.split('/').at(-1) });
  } catch (error) {
    await savePolicy({ ...policy, lastAttempt: now.toISOString(), lastError: error.message });
  }
}
