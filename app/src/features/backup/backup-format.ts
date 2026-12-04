import { BACKUP_STORE_NAMES, type StoreRecords } from '@/features/db/localdb';

/**
 * A full backup is one JSON file holding every store of the local database plus the preferences kept
 * in localStorage. `format` identifies the file, `version` is the file layout (bump it when the layout
 * changes), and `schemaVersion` is the IndexedDB schema the records were read from.
 */
export const BACKUP_FORMAT = 'numbers-go-up-backup';
export const BACKUP_VERSION = 1;

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  schemaVersion: number;
  createdAt: string; // ISO time
  app: string;
  data: StoreRecords;
  preferences: Record<string, string>;
}

export interface BackupSummary {
  createdAt: Date;
  datasets: number;
  days: number;
  notes: number;
  goals: number;
  images: number;
  preferences: number;
  datasetNames: string[];
}

/**
 * localStorage keys that describe this device or browser session, not the person's choices. They stay
 * out of backups, and a restore leaves them alone.
 */
const DEVICE_ONLY_KEYS = new Set([
  'ngu:visits',
  'ngu:visit-counted',
  'ngu:install-banner-dismissed-at',
  'ngu:pwa-installed',
]);
const DEVICE_ONLY_PREFIXES = ['ngu:backup-'];

export function isBackedUpPreference(key: string) {
  return !DEVICE_ONLY_KEYS.has(key) && !DEVICE_ONLY_PREFIXES.some(prefix => key.startsWith(prefix));
}

export function collectPreferences(storage: Storage): Record<string, string> {
  const prefs: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key == null || !isBackedUpPreference(key)) continue;
    const value = storage.getItem(key);
    if (value != null) prefs[key] = value;
  }
  return prefs;
}

/** Replaces this device's preferences with the backup's, keeping device-only keys. */
export function applyPreferences(storage: Storage, prefs: Record<string, string>) {
  const existing: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key != null && isBackedUpPreference(key)) existing.push(key);
  }
  existing.forEach(key => storage.removeItem(key));
  for (const [key, value] of Object.entries(prefs)) {
    if (isBackedUpPreference(key)) storage.setItem(key, value);
  }
}

export function buildBackup(data: StoreRecords, preferences: Record<string, string>, schemaVersion: number, now = new Date()): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    schemaVersion,
    createdAt: now.toISOString(),
    app: 'Numbers Go Up',
    data,
    preferences,
  };
}

/** e.g. numbers-go-up-backup-2026-12-04.json, in the person's local date. */
export function backupFileName(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `numbers-go-up-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

export class BackupError extends Error {}

/**
 * Reads a backup file and checks it is one this version of the app can restore. Throws a BackupError
 * with a message fit to show the person.
 */
export function parseBackup(text: string, currentSchemaVersion: number): BackupFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError("This file isn't a Numbers Go Up backup. It couldn't be read as JSON.");
  }
  if (!isObject(raw) || raw.format !== BACKUP_FORMAT) {
    throw new BackupError("This file isn't a Numbers Go Up backup. To bring in numbers from a spreadsheet, use Import in a calendar's menu.");
  }
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION
    || typeof raw.schemaVersion !== 'number' || raw.schemaVersion > currentSchemaVersion) {
    throw new BackupError('This backup was made by a newer version of Numbers Go Up. Reload the app to update it, then try again.');
  }
  if (!isObject(raw.data)) {
    throw new BackupError('This backup is missing its data.');
  }
  const data = {} as StoreRecords;
  for (const name of BACKUP_STORE_NAMES) {
    const records = raw.data[name] ?? [];
    if (!Array.isArray(records) || !records.every(isObject)) {
      throw new BackupError(`This backup is damaged: its ${name} can't be read.`);
    }
    data[name] = records;
  }
  for (const ds of data.datasets as Record<string, unknown>[]) {
    if (typeof ds.id !== 'string') throw new BackupError('This backup is damaged: a calendar has no id.');
  }
  for (const entry of data.entries as Record<string, unknown>[]) {
    if (typeof entry.datasetId !== 'string' || typeof entry.date !== 'string' || !Array.isArray(entry.numbers)) {
      throw new BackupError('This backup is damaged: some days can\'t be read.');
    }
  }
  const preferences: Record<string, string> = {};
  if (isObject(raw.preferences)) {
    for (const [key, value] of Object.entries(raw.preferences)) {
      if (typeof value === 'string') preferences[key] = value;
    }
  }
  const createdAt = typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
    ? raw.createdAt
    : new Date(0).toISOString();
  return {
    format: BACKUP_FORMAT,
    version: raw.version,
    schemaVersion: raw.schemaVersion,
    createdAt,
    app: typeof raw.app === 'string' ? raw.app : 'Numbers Go Up',
    data,
    preferences,
  };
}

export function summarizeBackup(backup: Pick<BackupFile, 'createdAt' | 'data' | 'preferences'>): BackupSummary {
  const { data } = backup;
  return {
    createdAt: new Date(backup.createdAt),
    datasets: data.datasets.length,
    days: (data.entries as { numbers?: unknown[] }[]).filter(e => (e.numbers?.length ?? 0) > 0).length,
    notes: data.notes.length,
    goals: (data.goals as { archived?: boolean }[]).filter(g => !g.archived).length,
    images: data.images.length,
    preferences: Object.keys(backup.preferences).length,
    datasetNames: (data.datasets as { name?: unknown }[]).map(d => (typeof d.name === 'string' ? d.name : 'Untitled')),
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
