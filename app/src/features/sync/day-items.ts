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
  { now, newId }: { now: number; newId: () => string },
): Required<DayItemFields> {
  const before = previous ? itemsOf(previous) : [];
  const unused = new Map<number, DayItem[]>();
  for (const item of before) unused.set(item.value, [...(unused.get(item.value) ?? []), item]);

  const items = numbers.map((value) => {
    const match = unused.get(value)?.shift();
    return match ?? { id: newId(), value };
  });

  const removed = { ...((previous as DayItemFields | undefined)?.removed ?? {}) };
  for (const left of unused.values()) {
    for (const item of left) removed[item.id] = now;
  }
  return { items, removed };
}

/**
 * Combines two versions of the same day: every number either side added, minus every number either
 * side removed. The order follows the newer version, with the other side's additions after it.
 * Both copies get exactly the same result whichever way round they merge.
 */
export function combineDays(newer: SyncRecord, older: SyncRecord): SyncRecord {
  const removed: Record<string, number> = { ...((older.removed as Record<string, number>) ?? {}) };
  for (const [id, at] of Object.entries((newer.removed as Record<string, number>) ?? {})) {
    removed[id] = Math.max(at, removed[id] ?? 0);
  }

  const seen = new Set<string>();
  const items: DayItem[] = [];
  for (const item of [...itemsOf(newer), ...itemsOf(older)]) {
    if (seen.has(item.id) || item.id in removed) continue;
    seen.add(item.id);
    items.push(item);
  }

  return {
    ...newer,
    numbers: items.map(item => item.value),
    items,
    removed,
  };
}
