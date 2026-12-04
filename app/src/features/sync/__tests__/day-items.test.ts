import { describe, expect, it } from 'vitest';
import { combineDays, itemsOf, reviseDayItems } from '../day-items';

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
    expect(second.items).toEqual([{ id: 'id2', value: 5 }, { id: 'id1', value: 1 }, { id: 'id4', value: 9 }]);
    expect(second.removed).toEqual({ id3: 100 });
  });

  it('combines the same way whichever side is newer', () => {
    const a = { numbers: [1, 2], items: [{ id: 'x', value: 1 }, { id: 'a', value: 2 }], removed: {}, modifiedAt: 2, modifiedBy: 'A' };
    const b = { numbers: [1, 3], items: [{ id: 'x', value: 1 }, { id: 'b', value: 3 }], removed: {}, modifiedAt: 1, modifiedBy: 'B' };
    expect(combineDays(a, b).numbers).toEqual([1, 2, 3]);
    expect(combineDays(combineDays(a, b), b)).toEqual(combineDays(a, b));
  });
});
