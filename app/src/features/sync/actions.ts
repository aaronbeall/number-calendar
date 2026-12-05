import { DB_SCHEMA_VERSION, readSyncData } from '@/features/db/localdb';
import { requestPersistentStorage } from '@/features/storage/persistent-storage';
import { recordBackup } from './backup-status';
import { getDeviceId } from './device';
import { mergeIntoLocal, previewMerge } from './engine';
import { deviceSyncContext, indexedDbStore } from './local-store';
import { buildSnapshot, parseSnapshot, snapshotFileName, type SyncSnapshot } from './snapshot';

/** Downloads everything on this device, deletions included, as one sync file. */
export async function downloadSyncFile(): Promise<{ fileName: string; bytes: number }> {
  const data = await readSyncData();
  const snapshot = buildSnapshot(data, { schemaVersion: DB_SCHEMA_VERSION, deviceId: getDeviceId() });
  const fileName = snapshotFileName();
  const blob = new Blob([JSON.stringify(snapshot)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the download before letting go of the data
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  recordBackup();
  void requestPersistentStorage();
  return { fileName, bytes: blob.size };
}

export async function readSyncFile(file: File): Promise<SyncSnapshot> {
  return parseSnapshot(await file.text(), DB_SCHEMA_VERSION);
}

export function previewSyncFile(snapshot: SyncSnapshot) {
  return previewMerge(indexedDbStore, snapshot.data, deviceSyncContext());
}

export function mergeSyncFile(snapshot: SyncSnapshot) {
  return mergeIntoLocal(indexedDbStore, snapshot.data, deviceSyncContext());
}
