import { collectPortableSettings } from '../services/backupFiles';

const journalKey = '@kow_restore_journal';
const writeSettings = async (storage, settings) => {
  const before = await collectPortableSettings(storage);
  await storage.multiSet(Object.entries(settings).map(([key, value]) => [key, JSON.stringify(value)]));
  await storage.multiRemove(Object.keys(before).filter(key => !Object.hasOwn(settings, key)));
};

export async function recoverInterruptedRestore(storage, inventory) {
  const journal = await storage.getItem(journalKey);
  if (!journal) return;
  const previous = JSON.parse(journal);
  await inventory.update(() => previous.inventory);
  await writeSettings(storage, previous.settings);
  await storage.removeItem(journalKey);
}

export async function restoreSnapshot(storage, inventory, replacement) {
  let settingsBefore;
  return inventory.replace(replacement.inventory, {
    async prepare(current) {
      settingsBefore = await collectPortableSettings(storage);
      await storage.setItem(journalKey, JSON.stringify({ inventory: current, settings: settingsBefore }));
      await writeSettings(storage, replacement.settings);
    },
    finish: () => storage.removeItem(journalKey),
    async rollback() {
      if (!settingsBefore) return;
      await writeSettings(storage, settingsBefore);
      await storage.removeItem(journalKey);
    },
  });
}
