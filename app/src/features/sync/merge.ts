import { combineDays } from './day-items';
import {
  emptyChangeSet,
  emptySyncData,
  makeDeletion,
  recordKey,
  stableStringify,
  SYNC_STORES,
  type ChangeSet,
  type Deletion,
  type SyncData,
  type SyncRecord,
  type SyncStoreName,
} from './model';

/** One side's current version of a record: the record itself, or the marker saying it was deleted. */
type Version =
  | { kind: 'record'; at: number; by: string; record: SyncRecord }
  | { kind: 'deleted'; at: number; by: string; deletion: Deletion };

export interface MergeStats {
  /** Records this copy didn't have */
  added: number;
  /** Records this copy had, replaced by a newer version */
  updated: number;
  /** Records this copy had, deleted elsewhere */
  deleted: number;
  /** Records both copies had changed differently; the newest change won */
  conflicts: number;
  /** Duplicate records folded together */
  deduped: number;
}

export interface MergeResult {
  /** The merged data: what both copies should hold afterwards */
  merged: SyncData;
  /** Changes that bring the local copy up to the merge */
  local: ChangeSet;
  /** Changes that bring the remote copy up to the merge */
  remote: ChangeSet;
  /** Counts from the local copy's point of view */
  stats: MergeStats;
}

export interface MergeOptions {
  /** This device, for markers the merge itself creates (dedupes, orphan cleanup) */
  deviceId: string;
  now?: number;
}

function versionOf(record: SyncRecord | undefined, deletion: Deletion | undefined): Version | undefined {
  const recordVersion: Version | undefined = record
    ? { kind: 'record', at: record.modifiedAt ?? 0, by: record.modifiedBy ?? '', record }
    : undefined;
  const deletedVersion: Version | undefined = deletion
    ? { kind: 'deleted', at: deletion.deletedAt, by: deletion.deletedBy, deletion }
    : undefined;
  if (!recordVersion) return deletedVersion;
  if (!deletedVersion) return recordVersion;
  return compareVersions(recordVersion, deletedVersion) >= 0 ? recordVersion : deletedVersion;
}

/** Newest change wins. Same time: a delete wins over an edit, then the higher device id, so every copy picks the same. */
function compareVersions(a: Version, b: Version): number {
  if (a.at !== b.at) return a.at - b.at;
  if (a.kind !== b.kind) return a.kind === 'deleted' ? 1 : -1;
  if (a.by !== b.by) return a.by > b.by ? 1 : -1;
  if (a.kind === 'record' && b.kind === 'record') {
    // Same stamp, different content: can only happen with hand-edited data. Pick one deterministically.
    const sa = stableStringify(a.record);
    const sb = stableStringify(b.record);
    return sa === sb ? 0 : sa > sb ? 1 : -1;
  }
  return 0;
}

function sameVersion(a: Version | undefined, b: Version | undefined) {
  if (!a || !b) return a === b;
  if (a.kind !== b.kind) return false;
  if (a.kind === 'deleted') return true; // deleted either way; the markers' times don't matter to the data
  return stableStringify(a.record) === stableStringify((b as Extract<Version, { kind: 'record' }>).record);
}

function index(data: SyncData, store: SyncStoreName) {
  const records = new Map<string, SyncRecord>();
  for (const record of data.records[store]) records.set(recordKey(store, record), record);
  const deletions = new Map<string, Deletion>();
  for (const deletion of data.deletions) {
    if (deletion.store !== store) continue;
    const existing = deletions.get(deletion.key);
    if (!existing || existing.deletedAt < deletion.deletedAt) deletions.set(deletion.key, deletion);
  }
  return { records, deletions };
}

/**
 * Merges two copies of the data record by record: the newest change wins, except days, whose numbers
 * are combined (see day-items.ts). Running it again with the result changes nothing,
 * and merging A into B gives the same data as merging B into A.
 */
export function mergeSyncData(local: SyncData, remote: SyncData, { deviceId, now = Date.now() }: MergeOptions): MergeResult {
  const merged = emptySyncData();
  const localChanges = emptyChangeSet();
  const remoteChanges = emptyChangeSet();
  const stats: MergeStats = { added: 0, updated: 0, deleted: 0, conflicts: 0, deduped: 0 };

  // 1. Pick the winning version of every record
  const winners = {} as Record<SyncStoreName, Map<string, { win: Version; local?: Version; remote?: Version }>>;
  for (const store of SYNC_STORES) {
    const l = index(local, store);
    const r = index(remote, store);
    const keys = new Set([...l.records.keys(), ...l.deletions.keys(), ...r.records.keys(), ...r.deletions.keys()]);
    const map = new Map<string, { win: Version; local?: Version; remote?: Version }>();
    for (const key of keys) {
      const lv = versionOf(l.records.get(key), l.deletions.get(key));
      const rv = versionOf(r.records.get(key), r.deletions.get(key));
      let win = !lv ? rv! : !rv ? lv : compareVersions(lv, rv) >= 0 ? lv : rv;
      // Both copies have the day: combine their numbers rather than keep one side's
      if (store === 'entries' && lv?.kind === 'record' && rv?.kind === 'record' && !sameVersion(lv, rv)) {
        const [newer, older] = win === lv ? [lv, rv] : [rv, lv];
        win = { ...newer, record: combineDays(newer.record, older.record) };
      }
      map.set(key, { win, local: lv, remote: rv });
    }
    winners[store] = map;
  }

  // 2. Records that belong to a deleted dataset go with it, so nothing is left behind
  const deletedDatasets = new Map<string, Version>();
  for (const [key, { win }] of winners.datasets) {
    if (win.kind === 'deleted') deletedDatasets.set(key, win);
  }
  for (const store of SYNC_STORES) {
    if (store === 'datasets') continue;
    for (const [key, slot] of winners[store]) {
      if (slot.win.kind !== 'record') continue;
      const parent = deletedDatasets.get(String(slot.win.record.datasetId));
      if (parent) slot.win = { kind: 'deleted', at: parent.at, by: parent.by, deletion: makeDeletion(store, key, parent.at, parent.by) };
    }
  }

  // 3. Fold duplicate achievements (two devices can each record the same achievement for a goal)
  const achievementGroups = new Map<string, string[]>();
  for (const [key, { win }] of winners.achievements) {
    if (win.kind !== 'record') continue;
    const a = win.record;
    const group = `${a.goalId}|${a.startedAt ?? ''}|${a.completedAt ?? ''}`;
    achievementGroups.set(group, [...(achievementGroups.get(group) ?? []), key]);
  }
  for (const keys of achievementGroups.values()) {
    if (keys.length < 2) continue;
    const ranked = keys
      .map(key => ({ key, record: (winners.achievements.get(key)!.win as Extract<Version, { kind: 'record' }>).record }))
      .sort((a, b) => Number(b.record.progress ?? 0) - Number(a.record.progress ?? 0) || a.key.localeCompare(b.key));
    for (const { key } of ranked.slice(1)) {
      const slot = winners.achievements.get(key)!;
      slot.win = { kind: 'deleted', at: now, by: deviceId, deletion: makeDeletion('achievements', key, now, deviceId) };
      stats.deduped++;
    }
  }

  // 4. Write out the merge and what each side needs to change
  for (const store of SYNC_STORES) {
    for (const [key, { win, local: lv, remote: rv }] of winners[store]) {
      if (win.kind === 'record') merged.records[store].push(win.record);
      else merged.deletions.push(win.deletion);

      if (!sameVersion(win, lv)) {
        apply(localChanges, store, key, win, !!lv && lv.kind === 'record');
        if (win.kind === 'record') {
          if (!lv || lv.kind === 'deleted') stats.added++;
          else {
            stats.updated++;
            if (rv && rv.kind === 'record' && !sameVersion(lv, rv)) stats.conflicts++;
          }
        } else if (lv && lv.kind === 'record') {
          stats.deleted++;
        }
      } else if (win.kind === 'deleted' && (!lv || lv.kind !== 'deleted' || lv.deletion.deletedAt !== win.deletion.deletedAt)) {
        // Already gone here, but keep the winning marker so the delete keeps travelling
        localChanges.deletions.push(win.deletion);
      }

      if (!sameVersion(win, rv)) {
        apply(remoteChanges, store, key, win, !!rv && rv.kind === 'record');
      } else if (win.kind === 'deleted' && (!rv || rv.kind !== 'deleted' || rv.deletion.deletedAt !== win.deletion.deletedAt)) {
        remoteChanges.deletions.push(win.deletion);
      }
    }
  }

  return { merged, local: localChanges, remote: remoteChanges, stats };
}

function apply(changes: ChangeSet, store: SyncStoreName, key: string, win: Version, hadRecord: boolean) {
  if (win.kind === 'record') {
    changes.put[store].push(win.record);
  } else {
    if (hadRecord) changes.remove[store].push(key);
    changes.deletions.push(win.deletion);
  }
}
