import { describe, expect, it } from 'vitest';
import { mergeIntoLocal, syncWithProvider, type LocalStore } from '../engine';
import { mergeSyncData } from '../merge';
import { applyChangeSet, emptySyncData, makeDeletion, recordKey, stableStringify, SYNC_STORES, type SyncData, type SyncRecord, type SyncStoreName } from '../model';
import { MemoryProvider } from '../providers/memory';
import { buildSnapshot, parseSnapshot, SnapshotError } from '../snapshot';

const T = 1_700_000_000_000;

function data(parts: Partial<Record<SyncStoreName, SyncRecord[]>> = {}, deletions: SyncData['deletions'] = []): SyncData {
  const d = emptySyncData();
  for (const s of SYNC_STORES) d.records[s] = parts[s] ?? [];
  d.deletions = deletions;
  return d;
}
const ds = (id: string, name: string, at: number, by = 'A') => ({ id, name, modifiedAt: at, modifiedBy: by });
const day = (datasetId: string, date: string, numbers: number[], at: number, by = 'A') => ({ datasetId, date, numbers, modifiedAt: at, modifiedBy: by });

/** Normalizes data for comparison: sorted records and deletions. */
function norm(d: SyncData) {
  const out: Record<string, string[]> = {};
  for (const s of SYNC_STORES) out[s] = d.records[s].map(r => `${recordKey(s, r)}=${stableStringify(r)}`).sort();
  out.deletions = d.deletions.map(x => `${x.id}@${x.deletedAt}`).sort();
  return out;
}

class MemoryStore implements LocalStore {
  data: SyncData;
  constructor(data: SyncData) { this.data = data; }
  async read() { return structuredClone(this.data); }
  async apply(changes: Parameters<LocalStore['apply']>[0]) { this.data = applyChangeSet(this.data, changes); }
}

describe('mergeSyncData', () => {
  it('takes records only one side has', () => {
    const local = data({ datasets: [ds('a', 'Steps', T)], entries: [day('a', '2026-12-01', [1], T)] });
    const remote = data({ datasets: [ds('a', 'Steps', T)], entries: [day('a', '2026-12-02', [2], T + 1, 'B')] });
    const r = mergeSyncData(local, remote, { deviceId: 'A' });
    expect(r.merged.records.entries.map(e => e.date).sort()).toEqual(['2026-12-01', '2026-12-02']);
    expect(r.stats).toMatchObject({ added: 1, updated: 0, deleted: 0 });
    expect(r.local.put.entries).toHaveLength(1);
    expect(r.remote.put.entries).toHaveLength(1);
  });

  it('keeps one record per day and combines numbers both devices added', () => {
    // Both devices started from the same old day [5, 7] (same ids), then each added a number offline
    const base = { items: [{ id: 'v-0-5', value: 5 }, { id: 'v-1-7', value: 7 }], removed: {} };
    const local = data({ entries: [{ ...day('a', '2026-12-01', [5, 7, 1], T + 5), items: [...base.items, { id: 'p1', value: 1 }], removed: {} }] });
    const remote = data({ entries: [{ ...day('a', '2026-12-01', [5, 7, 9], T + 9, 'B'), items: [...base.items, { id: 'l9', value: 9 }], removed: {} }] });
    const r = mergeSyncData(local, remote, { deviceId: 'A' });
    expect(r.merged.records.entries).toHaveLength(1);
    expect(r.merged.records.entries[0].numbers).toEqual([5, 7, 9, 1]);
    expect(r.stats).toMatchObject({ updated: 1, conflicts: 1 });
    expect(r.remote.put.entries[0].numbers).toEqual([5, 7, 9, 1]);
  });

  it('carries a number removed on one device, and keeps an edit as remove plus add', () => {
    const items = [{ id: 'v-0-5', value: 5 }, { id: 'v-1-7', value: 7 }];
    // Phone changed 7 to 8; laptop added 3
    const local = data({ entries: [{ ...day('a', '2026-12-01', [5, 8], T + 5), items: [items[0], { id: 'n8', value: 8 }], removed: { 'v-1-7': T + 5 } }] });
    const remote = data({ entries: [{ ...day('a', '2026-12-01', [5, 7, 3], T + 9, 'B'), items: [...items, { id: 'n3', value: 3 }], removed: {} }] });
    const r = mergeSyncData(local, remote, { deviceId: 'A' });
    expect(r.merged.records.entries[0].numbers).toEqual([5, 3, 8]);
  });

  it('treats the same old day on two devices as one, not a double', () => {
    const local = data({ entries: [day('a', '2026-12-01', [5, 7], T, 'A')] });
    const remote = data({ entries: [day('a', '2026-12-01', [5, 7], T, 'B')] });
    const r = mergeSyncData(local, remote, { deviceId: 'A' });
    expect(r.merged.records.entries[0].numbers).toEqual([5, 7]);
  });

  it('carries deletes, unless the record was edited after the delete', () => {
    const local = data({ entries: [day('a', '2026-12-01', [1], T), day('a', '2026-12-02', [2], T + 50)] });
    const remote = data({}, [
      makeDeletion('entries', 'a|2026-12-01', T + 10, 'B'),
      makeDeletion('entries', 'a|2026-12-02', T + 10, 'B'),
    ]);
    const r = mergeSyncData(local, remote, { deviceId: 'A' });
    expect(r.merged.records.entries.map(e => e.date)).toEqual(['2026-12-02']);
    expect(r.local.remove.entries).toEqual(['a|2026-12-01']);
    expect(r.stats.deleted).toBe(1);
    // The edit that beat the delete goes back to the remote copy
    expect(r.remote.put.entries.map(e => e.date)).toEqual(['2026-12-02']);
  });

  it('deletes the days, notes and goals of a deleted calendar, even ones added elsewhere', () => {
    const local = data({}, [makeDeletion('datasets', 'a', T + 10, 'A')]);
    const remote = data({
      datasets: [ds('a', 'Steps', T, 'B')],
      entries: [day('a', '2026-12-01', [1], T + 20, 'B')],
      goals: [{ id: 'g', datasetId: 'a', modifiedAt: T + 20, modifiedBy: 'B' }],
    });
    const r = mergeSyncData(local, remote, { deviceId: 'A' });
    expect(r.merged.records.datasets).toEqual([]);
    expect(r.merged.records.entries).toEqual([]);
    expect(r.merged.records.goals).toEqual([]);
    expect(r.remote.remove).toMatchObject({ datasets: ['a'], entries: ['a|2026-12-01'], goals: ['g'] });
  });

  it('folds duplicate achievements for the same goal and period', () => {
    const a1 = { id: 'x1', goalId: 'g', datasetId: 'a', progress: 3, startedAt: '2026-12', modifiedAt: T, modifiedBy: 'A' };
    const a2 = { id: 'x2', goalId: 'g', datasetId: 'a', progress: 5, startedAt: '2026-12', modifiedAt: T, modifiedBy: 'B' };
    const r = mergeSyncData(data({ achievements: [a1] }), data({ achievements: [a2] }), { deviceId: 'A', now: T + 1 });
    expect(r.merged.records.achievements).toEqual([a2]);
    expect(r.stats.deduped).toBe(1);
  });

  it('is symmetric, and merging again changes nothing', () => {
    const local = data(
      { datasets: [ds('a', 'Steps', T), ds('b', 'Money', T + 3)], entries: [day('a', '2026-12-01', [1], T + 4), day('a', '2026-12-03', [3], T + 1)] },
      [makeDeletion('entries', 'a|2026-12-04', T + 2, 'A')],
    );
    const remote = data(
      { datasets: [ds('a', 'Daily steps', T + 5, 'B')], entries: [day('a', '2026-12-01', [7], T + 4, 'B'), day('a', '2026-12-04', [4], T + 1, 'B')] },
      [makeDeletion('entries', 'a|2026-12-03', T + 6, 'B')],
    );
    const ab = mergeSyncData(local, remote, { deviceId: 'A' });
    const ba = mergeSyncData(remote, local, { deviceId: 'B' });
    expect(norm(ab.merged)).toEqual(norm(ba.merged));
    // Different numbers on the same day are combined; same-millisecond calendar edits: the higher device id wins everywhere
    expect(ab.merged.records.entries.find(e => e.date === '2026-12-01')!.numbers).toEqual([7, 1]);
    expect(ab.merged.records.datasets.find(d => d.id === 'a')!.name).toBe('Daily steps');
    // Applying each side's changes gives the merge
    expect(norm(applyChangeSet(local, ab.local))).toEqual(norm(ab.merged));
    expect(norm(applyChangeSet(remote, ab.remote))).toEqual(norm(ab.merged));
    const again = mergeSyncData(ab.merged, ab.merged, { deviceId: 'A' });
    expect(again.stats).toEqual({ added: 0, updated: 0, deleted: 0, conflicts: 0, deduped: 0 });
    expect(again.local.deletions).toEqual([]);
  });
});

describe('sync engine', () => {
  it('merging the same file twice adds nothing the second time', async () => {
    const store = new MemoryStore(data({ entries: [day('a', '2026-12-01', [1], T)] }));
    const file = data({ entries: [day('a', '2026-12-02', [2], T, 'B')] });
    expect((await mergeIntoLocal(store, file, { deviceId: 'A', schemaVersion: 10 })).added).toBe(1);
    expect((await mergeIntoLocal(store, file, { deviceId: 'A', schemaVersion: 10 })).added).toBe(0);
    expect(store.data.records.entries).toHaveLength(2);
  });

  it('keeps two devices in step through a shared copy', async () => {
    const provider = new MemoryProvider();
    const phone = new MemoryStore(data({ datasets: [ds('a', 'Steps', T)], entries: [day('a', '2026-12-01', [1], T)] }));
    const laptop = new MemoryStore(data());
    const ctx = (id: string) => ({ deviceId: id, schemaVersion: 10, now: () => T + 100 });

    expect((await syncWithProvider(phone, provider, ctx('A'))).pushed).toBe(true);
    const first = await syncWithProvider(laptop, provider, ctx('B'));
    expect(first.stats.added).toBe(2);
    expect(first.pushed).toBe(false);

    // Laptop edits a day and deletes another; phone adds one
    laptop.data = applyChangeSet(laptop.data, {
      put: { ...emptySyncData().records, entries: [day('a', '2026-12-01', [5], T + 200, 'B')] },
      remove: { datasets: [], entries: [], notes: [], images: [], goals: [], achievements: [] },
      deletions: [],
    });
    phone.data.records.entries.push(day('a', '2026-12-02', [2], T + 210));
    await syncWithProvider(laptop, provider, ctx('B'));
    await syncWithProvider(phone, provider, ctx('A'));
    await syncWithProvider(laptop, provider, ctx('B'));
    expect(norm(phone.data)).toEqual(norm(laptop.data));
    // Laptop's edit replaced 1 with 5 (no ids in this test data, so it reads as a new number list) and is combined
    expect(phone.data.records.entries.find(e => e.date === '2026-12-01')!.numbers).toContain(5);
  });

  it('starts over when another device pushes in between', async () => {
    const provider = new MemoryProvider();
    const other = buildSnapshot(data({ entries: [day('a', '2026-12-09', [9], T, 'B')] }), { schemaVersion: 10, deviceId: 'B' });
    let raced = false;
    provider.beforePush = () => { if (!raced) { raced = true; provider.overwrite(other); } };
    const phone = new MemoryStore(data({ entries: [day('a', '2026-12-01', [1], T)] }));
    const report = await syncWithProvider(phone, provider, { deviceId: 'A', schemaVersion: 10 });
    expect(report.attempts).toBe(2);
    expect(phone.data.records.entries).toHaveLength(2);
    const { snapshot } = await provider.pull();
    expect(snapshot!.data.records.entries).toHaveLength(2);
  });
});

describe('sync file', () => {
  it('round-trips through JSON', () => {
    const d = data({ datasets: [ds('a', 'Steps', T)] }, [makeDeletion('entries', 'a|2026-12-01', T, 'A')]);
    const parsed = parseSnapshot(JSON.stringify(buildSnapshot(d, { schemaVersion: 10, deviceId: 'A' })), 10);
    expect(parsed.data).toEqual(d);
  });

  it('rejects other files with a clear message', () => {
    expect(() => parseSnapshot('nope', 10)).toThrow(SnapshotError);
    expect(() => parseSnapshot('[["date","value"]]', 10)).toThrow(/isn't a Numbers Go Up sync file/);
    expect(() => parseSnapshot(JSON.stringify(buildSnapshot(data(), { schemaVersion: 11, deviceId: 'A' })), 10)).toThrow(/newer version/);
  });
});
