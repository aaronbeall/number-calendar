import { emptyStoreRecords, SYNC_STORES, type Deletion, type SyncData, type SyncStoreName } from './model';

/**
 * A sync snapshot is the whole data set plus its deletion markers, as one JSON document. It's what a
 * sync provider stores (a Dropbox file, a cloud row) and what "Save sync file" downloads, so the same
 * file works as a backup and can be merged into any copy.
 *
 * `version` is the snapshot layout; `schemaVersion` the IndexedDB schema the records came from.
 */
export const SNAPSHOT_FORMAT = 'numbers-go-up-sync';
export const SNAPSHOT_VERSION = 1;

export interface SyncSnapshot {
  format: typeof SNAPSHOT_FORMAT;
  version: number;
  schemaVersion: number;
  createdAt: string; // ISO time
  /** The device that wrote this snapshot */
  deviceId: string;
  data: SyncData;
}

export function buildSnapshot(data: SyncData, { schemaVersion, deviceId, now = new Date() }: { schemaVersion: number; deviceId: string; now?: Date }): SyncSnapshot {
  return { format: SNAPSHOT_FORMAT, version: SNAPSHOT_VERSION, schemaVersion, createdAt: now.toISOString(), deviceId, data };
}

/** e.g. numbers-go-up-2026-12-04.json, in the person's local date. */
export function snapshotFileName(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `numbers-go-up-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

export class SnapshotError extends Error {}

/**
 * Reads a snapshot and checks this version of the app can merge it. Throws a SnapshotError with a
 * message fit to show the person.
 */
export function parseSnapshot(text: string, currentSchemaVersion: number): SyncSnapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError("This file isn't a Numbers Go Up sync file. It couldn't be read as JSON.");
  }
  if (!isObject(raw) || raw.format !== SNAPSHOT_FORMAT) {
    throw new SnapshotError("This file isn't a Numbers Go Up sync file. To bring in numbers from a spreadsheet, use Import in a calendar's menu.");
  }
  if (typeof raw.version !== 'number' || raw.version > SNAPSHOT_VERSION
    || typeof raw.schemaVersion !== 'number' || raw.schemaVersion > currentSchemaVersion) {
    throw new SnapshotError('This file was made by a newer version of Numbers Go Up. Reload the app to update it, then try again.');
  }
  if (!isObject(raw.data) || !isObject(raw.data.records)) {
    throw new SnapshotError('This sync file is missing its data.');
  }
  const records = emptyStoreRecords();
  for (const name of SYNC_STORES) {
    const list = raw.data.records[name] ?? [];
    if (!Array.isArray(list) || !list.every(isObject)) {
      throw new SnapshotError(`This sync file is damaged: its ${name} can't be read.`);
    }
    records[name] = list;
  }
  for (const ds of records.datasets) {
    if (typeof ds.id !== 'string') throw new SnapshotError('This sync file is damaged: a calendar has no id.');
  }
  for (const entry of records.entries) {
    if (typeof entry.datasetId !== 'string' || typeof entry.date !== 'string' || !Array.isArray(entry.numbers)) {
      throw new SnapshotError("This sync file is damaged: some days can't be read.");
    }
  }
  const rawDeletions = Array.isArray(raw.data.deletions) ? raw.data.deletions : [];
  const deletions: Deletion[] = rawDeletions.filter((d): d is Deletion =>
    isObject(d) && typeof d.id === 'string' && typeof d.key === 'string' && typeof d.deletedAt === 'number'
    && typeof d.deletedBy === 'string' && (SYNC_STORES as readonly string[]).includes(d.store as SyncStoreName));
  return {
    format: SNAPSHOT_FORMAT,
    version: raw.version,
    schemaVersion: raw.schemaVersion,
    createdAt: typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt)) ? raw.createdAt : new Date(0).toISOString(),
    deviceId: typeof raw.deviceId === 'string' ? raw.deviceId : 'unknown',
    data: { records, deletions },
  };
}

export interface SnapshotSummary {
  datasets: number;
  days: number;
  notes: number;
  goals: number;
  images: number;
  datasetNames: string[];
}

export function summarizeData(data: SyncData): SnapshotSummary {
  const { records } = data;
  return {
    datasets: records.datasets.length,
    days: records.entries.filter(e => Array.isArray(e.numbers) && e.numbers.length > 0).length,
    notes: records.notes.length,
    goals: records.goals.filter(g => !g.archived).length,
    images: records.images.length,
    datasetNames: records.datasets.map(d => (typeof d.name === 'string' ? d.name : 'Untitled')),
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
