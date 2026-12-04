import { DB_SCHEMA_VERSION, readAllStores, replaceAllStores } from '@/features/db/localdb';
import { applyPreferences, backupFileName, buildBackup, collectPreferences, parseBackup, type BackupFile } from './backup-format';
import { recordBackup } from './backup-status';
import { requestPersistentStorage } from '@/features/storage/persistent-storage';

/** Reads everything on this device and downloads it as one JSON file. */
export async function downloadBackup(): Promise<{ fileName: string; bytes: number }> {
  const data = await readAllStores();
  const backup = buildBackup(data, collectPreferences(localStorage), DB_SCHEMA_VERSION);
  const json = JSON.stringify(backup);
  const fileName = backupFileName();
  const blob = new Blob([json], { type: 'application/json' });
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
  // Someone who keeps backups clearly wants their data kept; a good moment to ask the browser too.
  void requestPersistentStorage();
  return { fileName, bytes: blob.size };
}

export async function readBackupFile(file: File): Promise<BackupFile> {
  return parseBackup(await file.text(), DB_SCHEMA_VERSION);
}

/** Replaces all data and preferences on this device with the backup's. */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  await replaceAllStores(backup.data);
  applyPreferences(localStorage, backup.preferences);
  // The restored file is itself a backup of everything now on this device
  recordBackup();
}
