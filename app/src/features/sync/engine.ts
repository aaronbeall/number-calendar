import { mergeSyncData, type MergeResult, type MergeStats } from './merge';
import { isEmptyChangeSet, type ChangeSet, type SyncData } from './model';
import { buildSnapshot, type SyncSnapshot } from './snapshot';

/** This device's copy of the data, as the engine sees it. The app uses IndexedDB (see local-store.ts). */
export interface LocalStore {
  read(): Promise<SyncData>;
  apply(changes: ChangeSet): Promise<void>;
}

/**
 * Somewhere a shared copy lives: a file in the person's Dropbox, a row on a server, a test double.
 * A provider only stores and returns whole snapshots; all merging happens on the device.
 *
 * `revision` is whatever the provider uses to detect a write in between (a Dropbox `rev`, an ETag,
 * a row version). `push` must refuse with SyncConflictError when the stored revision isn't the one
 * expected, so two devices syncing at once can't overwrite each other.
 */
export interface SyncProvider {
  readonly id: string;
  readonly name: string;
  pull(): Promise<{ snapshot: SyncSnapshot | null; revision: string | null }>;
  push(snapshot: SyncSnapshot, expectedRevision: string | null): Promise<{ revision: string }>;
}

export class SyncConflictError extends Error {
  constructor(message = 'The shared copy changed while syncing') {
    super(message);
  }
}

export interface SyncContext {
  deviceId: string;
  schemaVersion: number;
  now?: () => number;
}

export interface SyncReport {
  /** What changed on this device */
  stats: MergeStats;
  /** Whether the shared copy was written */
  pushed: boolean;
  revision: string | null;
  attempts: number;
}

/** Works out what merging a snapshot would do here, without changing anything. */
export async function previewMerge(local: LocalStore, remote: SyncData, ctx: SyncContext): Promise<MergeResult> {
  return mergeSyncData(await local.read(), remote, { deviceId: ctx.deviceId, now: ctx.now?.() });
}

/** Merges a snapshot (such as a sync file) into this device. The snapshot itself is left as it is. */
export async function mergeIntoLocal(local: LocalStore, remote: SyncData, ctx: SyncContext): Promise<MergeStats> {
  const result = await previewMerge(local, remote, ctx);
  if (!isEmptyChangeSet(result.local)) await local.apply(result.local);
  return result.stats;
}

/**
 * Two-way sync with a provider: pull the shared copy, merge, apply what's new here, and push the
 * merge back if the shared copy is behind. If another device pushed in between, start over with its
 * copy (a few times at most).
 */
export async function syncWithProvider(local: LocalStore, provider: SyncProvider, ctx: SyncContext, maxAttempts = 3): Promise<SyncReport> {
  const total: MergeStats = { added: 0, updated: 0, deleted: 0, conflicts: 0, deduped: 0 };
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const { snapshot, revision } = await provider.pull();
    const localData = await local.read();
    const result = snapshot
      ? mergeSyncData(localData, snapshot.data, { deviceId: ctx.deviceId, now: ctx.now?.() })
      : null;

    if (result && !isEmptyChangeSet(result.local)) {
      await local.apply(result.local);
      for (const key of Object.keys(total) as (keyof MergeStats)[]) total[key] += result.stats[key];
    }

    const remoteBehind = !snapshot || !isEmptyChangeSet(result!.remote);
    if (!remoteBehind) return { stats: total, pushed: false, revision, attempts: attempt };

    const merged = result ? result.merged : localData;
    const out = buildSnapshot(merged, { schemaVersion: ctx.schemaVersion, deviceId: ctx.deviceId, now: new Date(ctx.now?.() ?? Date.now()) });
    try {
      const pushed = await provider.push(out, revision);
      return { stats: total, pushed: true, revision: pushed.revision, attempts: attempt };
    } catch (err) {
      if (!(err instanceof SyncConflictError) || attempt === maxAttempts) throw err;
    }
  }
  throw new SyncConflictError();
}
