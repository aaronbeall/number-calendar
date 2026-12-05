import { describe, expect, it } from 'vitest';
import { combineDays, itemsOf, reviseDayItems } from '../day-items';
import { mergeSyncData } from '../merge';
import { emptySyncData, type SyncRecord } from '../model';

let n = 0;
const ctx = { now: 100, newId: () => `id${++n}` };

describe('day items', () => {
  it('derives stable ids for days written before ids existed', () => {
    expect(itemsOf({ numbers: [5, 5, -2] })).toEqual([
      { id: 'v-0-5', value: 5 }, { id: 'v-1-5', value: 5 }, { id: 'v-2--2', value: -2 },
    ]);
  });

  it('keeps ids of numbers still there and records the ones removed', () => {
    n = 0;
    const first = reviseDayItems(undefined, [1, 5, 24], ctx);
    expect(first.items.map(i => i.id)).toEqual(['id1', 'id2', 'id3']);
    const second = reviseDayItems({ numbers: [1, 5, 24], ...first }, [5, 1, 9], ctx);
    expect(second.items).toEqual([{ id: 'id2', value: 5, at: 100 }, { id: 'id1', value: 1, at: 100 }, { id: 'id4', value: 9, at: 100 }]);
    expect(second.removed).toEqual({ id3: 100 });
  });

  it('combines the same way whichever side is newer', () => {
    const a = { numbers: [1, 2], items: [{ id: 'x', value: 1 }, { id: 'a', value: 2 }], removed: {}, modifiedAt: 2, modifiedBy: 'A' };
    const b = { numbers: [1, 3], items: [{ id: 'x', value: 1 }, { id: 'b', value: 3 }], removed: {}, modifiedAt: 1, modifiedBy: 'B' };
    expect(combineDays(a, b).numbers).toEqual([1, 2, 3]);
    expect(combineDays(combineDays(a, b), b)).toEqual(combineDays(a, b));
  });

  it('gives the same import the same ids on every device, and never reuses a removed id', () => {
    const phone = reviseDayItems({ numbers: [3] , items: [{ id: 'p', value: 3 }], removed: {} }, [3, 10, 20], { ...ctx, source: 'import' });
    const laptop = reviseDayItems(undefined, [10, 20], { ...ctx, now: 999, source: 'import' });
    expect(phone.items.slice(1).map(i => i.id)).toEqual(['i-0-10', 'i-1-20']);
    expect(laptop.items.map(i => i.id)).toEqual(['i-0-10', 'i-1-20']);
    // Importing again after removing the 10 makes a fresh number, not one the removal would hide
    const removedTen = reviseDayItems({ numbers: [20], items: [laptop.items[1]], removed: { 'i-0-10': 5 } }, [20, 10], { ...ctx, source: 'import' });
    expect(removedTen.items[1].id).toBe('i-0-10~1');
  });

  it('merging the same import from two devices keeps one copy', () => {
    const imp = (by: string, at: number) => {
      const fields = reviseDayItems(undefined, [10, 20], { now: at, newId: () => 'x', source: 'import' });
      return { datasetId: 'a', date: '2026-12-01', numbers: [10, 20], ...fields, modifiedAt: at, modifiedBy: by } as SyncRecord;
    };
    const local = emptySyncData(); local.records.entries = [imp('A', 1)];
    const remote = emptySyncData(); remote.records.entries = [imp('B', 2)];
    expect(mergeSyncData(local, remote, { deviceId: 'A' }).merged.records.entries[0].numbers).toEqual([10, 20]);
  });

  it('keeps the latest reading last, so a trend day closes on it', () => {
    const base = [{ id: 'v-0-80', value: 80 }];
    // Phone edited last (newer record) but its reading is older than the laptop's
    const phone = { numbers: [80, 81], items: [...base, { id: 'p', value: 81, at: 100 }], removed: {}, modifiedAt: 300, modifiedBy: 'A' };
    const laptop = { numbers: [80, 82], items: [...base, { id: 'l', value: 82, at: 200 }], removed: {}, modifiedAt: 250, modifiedBy: 'B' };
    expect(combineDays(phone, laptop).numbers).toEqual([80, 81, 82]);
    const earlier = { ...laptop, items: [...base, { id: 'l', value: 82, at: 50 }] };
    expect(combineDays(phone, earlier).numbers).toEqual([80, 82, 81]);
  });
});
