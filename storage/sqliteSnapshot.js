import * as SQLite from 'expo-sqlite';
import { snapshotKey } from './snapshot';

export function sqliteSnapshot(legacyStorage) {
  let connection;
  const open = () => {
    if (!connection) {
      connection = SQLite.openDatabaseAsync('kow-inventory.db').then(async db => {
        await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; CREATE TABLE IF NOT EXISTS inventory (id INTEGER PRIMARY KEY, payload TEXT NOT NULL);');
        return db;
      }).catch(error => {
        connection = null;
        throw error;
      });
    }
    return connection;
  };
  return {
    async getItem(key) {
      if (key !== snapshotKey) return legacyStorage.getItem(key);
      const db = await open();
      return (await db.getFirstAsync('SELECT payload FROM inventory WHERE id = 1'))?.payload ?? null;
    },
    async setItem(key, payload) {
      if (key !== snapshotKey) throw new Error('Cheie de inventar necunoscută.');
      const db = await open();
      await db.runAsync('INSERT INTO inventory (id, payload) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload', payload);
    },
  };
}
