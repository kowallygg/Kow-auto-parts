import { migrateReturns } from '../domain/history.js';
import { migrate } from '../domain/inventory.js';

export const snapshotKey = '@kow_inventory_v1';

export function createInventory(storage) {
  let state;
  let queue = Promise.resolve();
  return {
    async load() {
      const saved = await storage.getItem(snapshotKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.version !== 1 || ['stock', 'sales', 'usedQr', 'drafts'].some(key => !Array.isArray(parsed[key])) || ['archivedSales', 'archivedParts', 'trash'].some(key => parsed[key] != null && !Array.isArray(parsed[key]))) throw new Error('Date inventar invalide.');
        const next = migrateReturns({ ...parsed, archivedSales: parsed.archivedSales || [], archivedParts: parsed.archivedParts || [], trash: parsed.trash || [] });
        if (next.returnAudit !== parsed.returnAudit || next.returnedDefects !== parsed.returnedDefects) await storage.setItem(snapshotKey, JSON.stringify(next));
        state = next;
        return state;
      }
      const keys = { stock: 'stock_parts', sales: 'sales', usedQr: 'used_qr', lastPart: 'last_part' };
      const entries = await Promise.all(Object.entries(keys).map(async ([name, key]) => {
        const value = JSON.parse(await storage.getItem(`@kow_${key}`) || 'null');
        if (name !== 'lastPart' && value !== null && !Array.isArray(value)) throw new Error('Date istorice invalide.');
        return [name, value ?? (name === 'lastPart' ? null : [])];
      }));
      state = migrateReturns(migrate(Object.fromEntries(entries)));
      await storage.setItem(snapshotKey, JSON.stringify(state));
      return state;
    },
    update(transform) {
      const pending = queue.then(async () => {
        if (!state) throw new Error('Inventarul nu a fost încărcat.');
        const next = transform(state);
        if (next !== state) {
          await storage.setItem(snapshotKey, JSON.stringify(next));
          state = next;
        }
        return state;
      });
      queue = pending.catch(() => {});
      return pending;
    },
  };
}
