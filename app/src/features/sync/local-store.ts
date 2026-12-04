import { applySyncChanges, DB_SCHEMA_VERSION, readSyncData } from '@/features/db/localdb';
import { getDeviceId } from './device';
import type { LocalStore, SyncContext } from './engine';

/** This device's IndexedDB as a sync LocalStore. */
export const indexedDbStore: LocalStore = {
  read: readSyncData,
  apply: applySyncChanges,
};

export function deviceSyncContext(): SyncContext {
  return { deviceId: getDeviceId(), schemaVersion: DB_SCHEMA_VERSION };
}
