/**
 * The sync model. Every record carries a change stamp (`modifiedAt`, `modifiedBy`), and deleting a
 * record leaves a deletion marker (a tombstone) so the delete can travel to other copies. With those,
 * any two copies of the data (this device and a Dropbox file, a cloud server, another device's export)
 * can be merged record by record: the newest change wins, and a delete beats older edits.
 *
 * This file has no IndexedDB code, so the merge can be tested and reused by any sync provider.
 */

/** Every store that syncs, in a fixed order. */
export const SYNC_STORES = ['datasets', 'entries', 'notes', 'images', 'goals', 'achievements'] as const;
export type SyncStoreName = typeof SYNC_STORES[number];

/** Stores keyed by [datasetId, date] rather than an id. */
const COMPOSITE_STORES = new Set<SyncStoreName>(['entries', 'notes']);

/** Fields every synced record gets when it's written on this device. */
export interface SyncStamp {
  /** When this record was last changed, in ms since epoch. */
  modifiedAt?: number;
  /** The device that made that change. Breaks ties between changes made in the same millisecond. */
  modifiedBy?: string;
}

export type SyncRecord = Record<string, unknown> & SyncStamp;

/** A deletion marker. Kept so a delete reaches other copies instead of the record coming back. */
export interface Deletion {
  /** `${store}:${key}` */
  id: string;
  store: SyncStoreName;
  key: string;
  deletedAt: number;
  deletedBy: string;
}

export type StoreRecords = Record<SyncStoreName, SyncRecord[]>;

/** Everything that syncs: the live records of each store and the deletion markers. */
export interface SyncData {
  records: StoreRecords;
  deletions: Deletion[];
}

/** What to change in one copy so it matches the merge. */
export interface ChangeSet {
  put: StoreRecords;
  remove: Record<SyncStoreName, string[]>;
  /** Deletion markers to add (for removed records) */
  deletions: Deletion[];
}

export function emptyStoreRecords(): StoreRecords {
  return { datasets: [], entries: [], notes: [], images: [], goals: [], achievements: [] };
}

export function emptySyncData(): SyncData {
  return { records: emptyStoreRecords(), deletions: [] };
}

export function emptyChangeSet(): ChangeSet {
  return {
    put: emptyStoreRecords(),
    remove: { datasets: [], entries: [], notes: [], images: [], goals: [], achievements: [] },
    deletions: [],
  };
}

export function isEmptyChangeSet(changes: ChangeSet) {
  return changes.deletions.length === 0
    && SYNC_STORES.every(s => changes.put[s].length === 0 && changes.remove[s].length === 0);
}

/** A record's identity within its store, as a string. Entries and notes are one per dataset and date. */
export function recordKey(store: SyncStoreName, record: SyncRecord): string {
  if (COMPOSITE_STORES.has(store)) return `${record.datasetId}|${record.date}`;
  return String(record.id);
}

/** Turns a record key back into the IndexedDB key for that store. */
export function storeKey(store: SyncStoreName, key: string): IDBValidKey {
  if (COMPOSITE_STORES.has(store)) {
    const at = key.indexOf('|');
    return [key.slice(0, at), key.slice(at + 1)];
  }
  return key;
}

export function deletionId(store: SyncStoreName, key: string) {
  return `${store}:${key}`;
}

export function makeDeletion(store: SyncStoreName, key: string, deletedAt: number, deletedBy: string): Deletion {
  return { id: deletionId(store, key), store, key, deletedAt, deletedBy };
}

/** JSON with sorted object keys, so two equal records always compare equal. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.keys(value as object)
      .filter(k => (value as Record<string, unknown>)[k] !== undefined)
      .sort()
      .map(k => `${JSON.stringify(k)}:${stableStringify((value as Record<string, unknown>)[k])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/** Applies a change set to in-memory data (what IndexedDB does in applySyncChanges). */
export function applyChangeSet(data: SyncData, changes: ChangeSet): SyncData {
  const records = emptyStoreRecords();
  for (const store of SYNC_STORES) {
    const map = new Map(data.records[store].map(r => [recordKey(store, r), r]));
    for (const key of changes.remove[store]) map.delete(key);
    for (const record of changes.put[store]) map.set(recordKey(store, record), record);
    records[store] = [...map.values()];
  }
  const deletions = new Map(data.deletions.map(d => [d.id, d]));
  for (const store of SYNC_STORES) {
    for (const record of changes.put[store]) deletions.delete(deletionId(store, recordKey(store, record)));
  }
  for (const deletion of changes.deletions) deletions.set(deletion.id, deletion);
  return { records, deletions: [...deletions.values()] };
}
