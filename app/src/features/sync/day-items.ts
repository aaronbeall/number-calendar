/**
 * Per-number identity inside a day, so two devices that change the same day can be combined instead
 * of one overwriting the other.
 *
 * A day record keeps `numbers` (what the app reads, unchanged) plus:
 * - `items`: one `{ id, value }` per number, in the same order as `numbers`
 * - `removed`: ids of numbers taken out of the day, with when (so a removal reaches other copies)
 *
 * Editing a day (the expression input replaces the whole list) keeps the ids of numbers that are
 * still there, gives new numbers new ids, and records the ones that went. Changing a number counts as
 * removing the old value and adding the new one.
 */
import type { SyncRecord } from './model';

export interface DayItem {
  id: string;
  value: number;
  /** When the number was added (ms). Missing on numbers from before ids existed. */
  at?: number;
}

export interface DayItemFields {
  items?: DayItem[];
  removed?: Record<string, number>;
}

/**
 * Ids for numbers that existed before ids did. They depend only on position and value, so the same
 * old day on two devices gets the same ids and merges into one copy instead of doubling.
 */
export function legacyItemId(index: number, value: number) {
  return `v-${index}-${value}`;
}

/**
 * Ids for imported numbers: the k-th new number of an import, with its value. Importing the same file
 * on two devices gives the same ids, so the merge keeps one copy instead of doubling every day.
 */
export function importItemId(k: number, value: number) {
  return `i-${k}-${value}`;
}

/** The items of a day, deriving them for records written before items existed. */
export function itemsOf(day: object): DayItem[] {
  const record = day as { numbers?: unknown } & DayItemFields;
  const numbers = Array.isArray(record.numbers) ? (record.numbers as number[]) : [];
  const items = record.items;
  if (Array.isArray(items) && items.length === numbers.length && items.every((item, i) => item?.value === numbers[i])) {
    return items;
  }
  return numbers.map((value, i) => ({ id: legacyItemId(i, value), value }));
}

/**
 * The fields to write when a day's numbers change from `previous` to `numbers`. Numbers still in the
 * list keep their ids (matched by value, in order); the rest are new or removed.
 */
export function reviseDayItems(
  previous: object | undefined,
  numbers: number[],
  { now, newId, source = 'typed' }: { now: number; newId: () => string; source?: 'typed' | 'import' },
): Required<DayItemFields> {
  const before = previous ? itemsOf(previous) : [];
  const unused = new Map<number, DayItem[]>();
  for (const item of before) unused.set(item.value, [...(unused.get(item.value) ?? []), item]);

  const removed = { ...((previous as DayItemFields | undefined)?.removed ?? {}) };
  // Typed numbers get random ids (typing 5 twice is two numbers). Imported ones get ids from their
  // place in the import, made unique against ids this day has used, removed ones included.
  const used = new Set([...before.map(item => item.id), ...Object.keys(removed)]);
  let k = 0;
  const makeId = (value: number) => {
    if (source === 'typed') return newId();
    const base = importItemId(k++, value);
    let id = base;
    for (let n = 1; used.has(id); n++) id = `${base}~${n}`;
    used.add(id);
    return id;
  };

  const items = numbers.map((value) => {
    const match = unused.get(value)?.shift();
    return match ?? { id: makeId(value), value, at: now };
  });

  for (const left of unused.values()) {
    for (const item of left) removed[item.id] = now;
  }
  return { items, removed };
}

/**
 * Combines two versions of the same day: every number either side added, minus every number either
 * side removed. The order follows the newer version; each number only the other side has goes in by
 * when it was added, so in a trend day the latest reading stays last (it's the day's Close).
 * Both copies get exactly the same result whichever way round they merge.
 */
export function combineDays(newer: SyncRecord, older: SyncRecord): SyncRecord {
  const removed: Record<string, number> = { ...((older.removed as Record<string, number>) ?? {}) };
  for (const [id, at] of Object.entries((newer.removed as Record<string, number>) ?? {})) {
    removed[id] = Math.max(at, removed[id] ?? 0);
  }

  const items = itemsOf(newer).filter(item => !(item.id in removed));
  const seen = new Set(items.map(item => item.id));
  for (const item of itemsOf(older)) {
    if (seen.has(item.id) || item.id in removed) continue;
    seen.add(item.id);
    // After the last number added no later than this one
    const at = item.at ?? 0;
    let index = 0;
    for (let i = 0; i < items.length; i++) {
      if ((items[i].at ?? 0) <= at) index = i + 1;
    }
    items.splice(index, 0, item);
  }

  return {
    ...newer,
    numbers: items.map(item => item.value),
    items,
    removed,
  };
}
