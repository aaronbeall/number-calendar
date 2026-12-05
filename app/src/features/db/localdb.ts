import type { AchievementBadgeColor, AchievementBadgeIcon, AchievementBadgeStyle } from '@/lib/achievements';
import type { DatasetIconName } from '@/lib/dataset-icons';
import { isDayKey, isMonthKey, isWeekKey, parseDayKey, parseMonthKey, parseWeekKey, parseYearKey, toMonthKey, toYearKey, type DateKeyType } from '@/lib/friendly-date';
import { getMonthDays, getMonthWeeks, getWeekDays, getYearDays, getYearMonths, getYearWeeks } from '@/lib/calendar';
import type { NumberMetric, NumberSource } from '@/lib/stats';
import { openDB } from 'idb';
import { nanoid } from 'nanoid';
import { getDeviceId } from '@/features/sync/device';
import { itemsOf, reviseDayItems, type DayItemFields } from '@/features/sync/day-items';
import { deletionId, makeDeletion, recordKey, storeKey, SYNC_STORES, type ChangeSet, type Deletion, type SyncData, type SyncRecord, type SyncStamp, type SyncStoreName } from '@/features/sync/model';

// Dataset entity
export interface Dataset {
  id: string;
  name: string;
  description?: string;
  icon?: DatasetIconName;
  tracking: Tracking;
  valence: Valence;
  createdAt: number | ISODateString;
  updatedAt: number | ISODateString;
}

export type ISODateString = `${number}-${number}-${number}T${number}:${number}:${number}Z`;

/**
 * Types of tracking:
 * - 'trend': daily values tracked as a time series (focus on deltas)
 * - 'series': daily values tracked as a cumulative series (focus on totals)
 */
export type Tracking = 'trend' | 'series';

/**
 * Valence types:
 * - 'positive': positive or higher values are better
 * - 'negative': negative or lower values are better
 * - 'neutral': all values are the same
 */
export type Valence = 'positive' | 'negative' | 'neutral';

export type DayNumbers = number[];

export type DayEntry = {
  date: DayKey; // YYYY-MM-DD
  numbers: DayNumbers;
  datasetId: string;
};

// Not used yet 
export type NumberEntry = {
  createdAt: number;
  updatedAt: number;
  number: number;
  expression?: string; // e.g. "2+3" or "5*4"
  note?: string;
  tags?: string[];
}

// Date/Week/Month/Year key types
export type DayKey = `${number}-${number}-${number}`;  // YYYY-MM-DD
export type WeekKey = `${number}-W${number}`;          // YYYY-Www
export type MonthKey = `${number}-${number}`;          // YYYY-MM
export type YearKey = `${number}`;                     // YYYY

// Unified time key type
export type DateKey = DayKey | WeekKey | MonthKey | YearKey;

// Note type
export interface Note {
  datasetId: string;
  date: DateKey;
  text: string;
  createdAt: number;
  updatedAt: number;
}

// ImageAttachment type
export interface ImageAttachment {
  id: string;
  datasetId: string;
  date: DateKey;
  imageData: string; // base64 or Blob string
  mimeType: string;
  createdAt: number;
  updatedAt: number;
}

// Generic metric goal type, can be used as a target (repeating), milestone (one-time), or achievement requirement
export type GoalTarget = {
  metric: NumberMetric;
  source: NumberSource;
  value?: number;
  range?: [number, number];
} & GoalCondition;

// Condition for goals
export type GoalCondition = 
  { condition: 'above' | 'below' | 'equal'; value: number; }
  | { condition: 'inside' | 'outside'; range: [number, number]; }

// Reward visuals for goals
export type GoalBadge = {
  style: AchievementBadgeStyle;
  color: AchievementBadgeColor;
  icon?: AchievementBadgeIcon;
  label?: string;
}

// Goal entity -- used for milestones, targets, and achievements
export type Goal = {
  id: string;
  datasetId: string;
  createdAt: number;
  title: string;
  description?: string;
  badge: GoalBadge;
  type: GoalType;
  archived?: boolean;

  target: GoalTarget;
  targetDate?: DayKey;
  timePeriod: TimePeriod; 
  count: number; // Used for streaks or multiple completions
  consecutive?: boolean; // Consecutive allows null gaps, but not failures
  // resets?: TimePeriod; // Used to reset counting at specific intervals -- TODO
  // repeatable?: boolean; // Whether the goal can be achieved multiple times -- TODO
}


export type GoalRequirements = Pick<Goal, 'target' | 'targetDate' | 'timePeriod' | 'count' | 'consecutive'>;

export type GoalType = 'milestone' | 'target' | 'goal';

// Goal time period types
export type TimePeriod = DateKeyType | 'anytime';

export type DateKeyByPeriod<T extends TimePeriod> = {
  day: DayKey;
  week: WeekKey;
  month: MonthKey;
  year: YearKey;
  anytime: null;
}[T];

// Achievement -- tracks user progress on goals, each goal can potentially have multiple achievements
export interface Achievement {
  id: string;
  goalId: string;
  datasetId: string;
  progress: number; // For goals with count > 1
  startedAt?: DateKey; // corresponds to the goal.timePeriod type
  completedAt?: DateKey; // corresponds to the goal.timePeriod type
}

const DB_NAME = 'number-calendar';
const STORE_DEFS = [
  { name: 'datasets', keyPath: 'id', indexes: [] },
  { name: 'entries', keyPath: ['datasetId', 'date'], indexes: ['datasetId', 'date'] },
  { name: 'notes', keyPath: ['datasetId', 'date'], indexes: ['datasetId', 'date'] },
  { name: 'images', keyPath: 'id', indexes: ['datasetId', ['datasetId', 'date']] },
  { name: 'goals', keyPath: 'id', indexes: ['datasetId'] },
  { name: 'achievements', keyPath: 'id', indexes: ['goalId', 'datasetId'] },
  // Deletion markers for sync, one per deleted record: { id: 'store:key', store, key, deletedAt, deletedBy }
  { name: 'deletions', keyPath: 'id', indexes: [] },
];
const DB_VERSION = 10;

function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    async upgrade(db, oldVersion, _newVersion, transaction) {
      // Migration from old 'calendar' object store structure
      if (oldVersion < 4 && db.objectStoreNames.contains('calendar')) {
        // Get all old calendar entries
        const calendarStore = transaction.objectStore('calendar');
        const oldEntries = await calendarStore.getAll();
        
        // Create default dataset for migrated data if it doesn't exist
        let datasetsStore;
        if (!db.objectStoreNames.contains('datasets')) {
          datasetsStore = db.createObjectStore('datasets', { keyPath: 'id' });
        } else {
          datasetsStore = transaction.objectStore('datasets');
        }
        
        const defaultDataset: Dataset = {
          id: nanoid(),
          name: 'My Numbers',
          description: 'Migrated from previous version',
          icon: 'database',
          tracking: 'series',
          valence: 'positive',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        
        await datasetsStore.put(defaultDataset);
        
        // Create entries store with new structure
        let entriesStore;
        if (!db.objectStoreNames.contains('entries')) {
          entriesStore = db.createObjectStore('entries', { keyPath: 'date' });
          entriesStore.createIndex('datasetId', 'datasetId');
          entriesStore.createIndex('datasetId_date', ['datasetId', 'date']);
        } else {
          entriesStore = transaction.objectStore('entries');
        }
        
        // Migrate old entries to new format
        for (const oldEntry of oldEntries) {
          if (oldEntry.date && Array.isArray(oldEntry.numbers)) {
            await entriesStore.put({
              date: oldEntry.date as DayKey,
              numbers: oldEntry.numbers,
              datasetId: defaultDataset.id,
            });
          }
        }
        
        // Delete old calendar store
        db.deleteObjectStore('calendar');
        
        console.log(`Migrated ${oldEntries.length} entries from calendar store`);
      }
      
      // Create/update all stores and indexes
      for (const def of STORE_DEFS) {
        let store;
        if (!db.objectStoreNames.contains(def.name)) {
          store = db.createObjectStore(def.name, { keyPath: def.keyPath });
        } else {
          store = transaction.objectStore(def.name);
        }
        for (const idx of def.indexes) {
          const idxName = Array.isArray(idx) ? idx.join('_') : idx;
          if (!store.indexNames.contains(idxName)) {
            store.createIndex(idxName, idx);
          }
        }
      }

      // Migration for adding icon/tracking fields to datasets (version < 5)
      if (oldVersion < 5) {
        if (db.objectStoreNames.contains('datasets')) {
          const dsStore = transaction.objectStore('datasets');
          const existing = await dsStore.getAll();
          for (const ds of existing) {
            // Only modify if missing tracking (new field)
            if (!('tracking' in ds)) {
              ds.tracking = 'series';
            }
            if (!('icon' in ds)) {
              ds.icon = 'database';
            }
            await dsStore.put(ds);
          }
          console.log(`Migrated ${existing.length} datasets to add icon/tracking fields`);
        }
      }

      // Migration for adding unified valence field directly (version < 6)
      // Note: legacy expanded valence values were never deployed, so we assign
      // the unified semantics immediately.
      if (oldVersion < 6) {
        if (db.objectStoreNames.contains('datasets')) {
          const dsStore = transaction.objectStore('datasets');
          const existing = await dsStore.getAll();
          for (const ds of existing) {
            if (!('valence' in ds)) {
              // Default to positive; callers may edit later.
              ds.valence = 'positive';
            }
            await dsStore.put(ds);
          }
          console.log(`Migrated ${existing.length} datasets to unified valence field`);
        }
      }

      // Migration for changing entries/notes keyPath to composite key (version < 8)
      if (oldVersion < 8) {
        // Migrate entries store
        if (db.objectStoreNames.contains('entries')) {
          const oldEntriesStore = transaction.objectStore('entries');
          const allEntries = await oldEntriesStore.getAll();
          
          // Delete and recreate the store with new keyPath
          db.deleteObjectStore('entries');
          const newEntriesStore = db.createObjectStore('entries', { keyPath: ['datasetId', 'date'] });
          newEntriesStore.createIndex('datasetId', 'datasetId');
          newEntriesStore.createIndex('date', 'date');
          
          // Re-add all entries
          for (const entry of allEntries) {
            await newEntriesStore.put(entry);
          }
          console.log(`Migrated ${allEntries.length} entries to composite key`);
        }

        // Migrate notes store
        if (db.objectStoreNames.contains('notes')) {
          const oldNotesStore = transaction.objectStore('notes');
          const allNotes = await oldNotesStore.getAll();
          
          // Delete and recreate the store with new keyPath
          db.deleteObjectStore('notes');
          const newNotesStore = db.createObjectStore('notes', { keyPath: ['datasetId', 'date'] });
          newNotesStore.createIndex('datasetId', 'datasetId');
          newNotesStore.createIndex('date', 'date');
          
          // Re-add all notes
          for (const note of allNotes) {
            await newNotesStore.put(note);
          }
          console.log(`Migrated ${allNotes.length} notes to composite key`);
        }
      }

      // Migration for adding goals and achievements stores (version < 9)
      if (oldVersion < 9) {
        if (!db.objectStoreNames.contains('goals')) {
          const goalsStore = db.createObjectStore('goals', { keyPath: 'id' });
          goalsStore.createIndex('datasetId', 'datasetId');
        }
        if (!db.objectStoreNames.contains('achievements')) {
          const achievementsStore = db.createObjectStore('achievements', { keyPath: 'id' });
          achievementsStore.createIndex('goalId', 'goalId');
          achievementsStore.createIndex('datasetId', 'datasetId');
        }
      }

      // Sync stamps (version < 10): every record gets modifiedAt/modifiedBy so copies can be merged.
      // Use the best time we know for each record, so the fresher copy tends to win a first merge.
      if (oldVersion < 10 && oldVersion > 0) {
        const deviceId = getDeviceId();
        const toTime = (value: unknown) => {
          const time = typeof value === 'number' ? value : typeof value === 'string' ? Date.parse(value) : NaN;
          return Number.isFinite(time) ? time : 0;
        };
        const dsStore = transaction.objectStore('datasets');
        const datasetTimes = new Map<string, number>();
        for (const ds of await dsStore.getAll()) {
          datasetTimes.set(ds.id, toTime(ds.updatedAt) || toTime(ds.createdAt));
        }
        for (const name of SYNC_STORES) {
          const store = transaction.objectStore(name);
          let cursor = await store.openCursor();
          while (cursor) {
            const record = cursor.value;
            if (name === 'entries' && !record.items) {
              // Ids for each number that depend only on position and value, so the same day on two devices merges cleanly
              record.items = itemsOf(record);
              record.removed = {};
            }
            if (record.modifiedAt == null || name === 'entries') {
              const own = name === 'entries' ? 0 : toTime(record.updatedAt) || toTime(record.createdAt);
              record.modifiedAt ??= own || datasetTimes.get(name === 'datasets' ? record.id : record.datasetId) || 0;
              record.modifiedBy ??= deviceId;
              await cursor.update(record);
            }
            cursor = await cursor.continue();
          }
        }
      }
    },
  });
}

// Sync stamps: every write on this device records when and where it happened
function stamp<T extends object>(record: T): T & SyncStamp {
  return { ...record, modifiedAt: Date.now(), modifiedBy: getDeviceId() };
}

type SyncTx = { objectStore(name: 'deletions'): { delete(key: string): Promise<unknown> } };

/** A record written here is live again, so drop any deletion marker for it. */
function clearDeletion(tx: SyncTx, store: SyncStoreName, record: SyncRecord) {
  return tx.objectStore('deletions').delete(deletionId(store, recordKey(store, record)));
}

/** Stamps and writes a record, in one transaction with clearing its deletion marker. */
async function putStamped<T extends object>(store: SyncStoreName, record: T, mode: 'put' | 'add' = 'put'): Promise<T & SyncStamp> {
  const db = await getDb();
  const stamped = stamp(record);
  const tx = db.transaction([store, 'deletions'], 'readwrite');
  await Promise.all([
    mode === 'add' ? tx.objectStore(store).add(stamped) : tx.objectStore(store).put(stamped),
    clearDeletion(tx, store, stamped as SyncRecord),
    tx.done,
  ]);
  return stamped;
}

/** saveDay and saveNote touch the dataset's updatedAt; that isn't an edit of the dataset, so its sync stamp stays. */
async function touchDataset(datasetId: string) {
  const db = await getDb();
  const ds = await db.get('datasets', datasetId) as Dataset | undefined;
  if (ds) {
    ds.updatedAt = new Date().toISOString() as ISODateString;
    await db.put('datasets', ds);
  }
}

// Dataset CRUD
export async function createDataset(dataset: Dataset): Promise<void> {
  await putStamped('datasets', dataset, 'add');
}

export async function getDataset(id: string): Promise<Dataset | null> {
  const db = await getDb();
  return await db.get('datasets', id) ?? null;
}

export async function updateDataset(dataset: Dataset): Promise<void> {
  await putStamped('datasets', dataset);
}

export async function deleteDataset(id: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction([...SYNC_STORES, 'deletions'], 'readwrite');
  const deletedAt = Date.now();
  const deviceId = getDeviceId();
  const deletions = tx.objectStore('deletions');

  // Leave a deletion marker for each record, so the delete reaches other copies when they sync
  const deleteByDatasetId = async (storeName: Exclude<SyncStoreName, 'datasets'>) => {
    const store = tx.objectStore(storeName);
    const records = await store.index('datasetId').getAll(id) as SyncRecord[];
    await Promise.all(records.map((record) => {
      const key = recordKey(storeName, record);
      return Promise.all([store.delete(storeKey(storeName, key)), deletions.put(makeDeletion(storeName, key, deletedAt, deviceId))]);
    }));
  };

  await tx.objectStore('datasets').delete(id);
  await deletions.put(makeDeletion('datasets', id, deletedAt, deviceId));
  await deleteByDatasetId('entries');
  await deleteByDatasetId('notes');
  await deleteByDatasetId('images');
  await deleteByDatasetId('goals');
  await deleteByDatasetId('achievements');
  await tx.done;
}

export async function listDatasets(): Promise<Dataset[]> {
  const db = await getDb();
  return await db.getAll('datasets');
}

// Goal CRUD
export async function listGoals(datasetId: string): Promise<Goal[]> {
  const db = await getDb();
  const goals = await db.getAllFromIndex('goals', 'datasetId', datasetId);
  return goals.filter(goal => !goal.archived);
}

export async function createGoal(goal: Goal): Promise<void> {
  await putStamped('goals', goal, 'add');
}

export async function updateGoal(goal: Goal): Promise<void> {
  await putStamped('goals', goal);
}

export async function archiveGoal(goal: Goal): Promise<void> {
  await putStamped('goals', { ...goal, archived: true });
}

// Achievement CRUD
export async function listAchievements(goalId: string): Promise<Achievement[]> {
  const db = await getDb();
  return await db.getAllFromIndex('achievements', 'goalId', goalId);
}

export async function createAchievement(achievement: Achievement): Promise<void> {
  await putStamped('achievements', achievement, 'add');
}

export async function updateAchievement(achievement: Achievement): Promise<void> {
  await putStamped('achievements', achievement);
}

// Day Entry CRUD
export async function saveDay(datasetId: string, date: DayKey, numbers: number[], { source = 'typed' }: { source?: 'typed' | 'import' } = {}) {
  // Keep each number's id, so edits of the same day on two devices combine when they sync
  const db = await getDb();
  const previous = await db.get('entries', [datasetId, date]) as (DayEntry & DayItemFields) | undefined;
  const { items, removed } = reviseDayItems(previous, numbers, { now: Date.now(), newId: () => nanoid(10), source });
  await putStamped('entries', { datasetId, date, numbers, items, removed });
  // Also update the dataset's updatedAt timestamp
  await touchDataset(datasetId);
}

export async function loadDay(datasetId: string, date: DayKey): Promise<number[]> {
  const db = await getDb();
  // Use the composite key directly
  const entry = await db.get('entries', [datasetId, date]);
  return entry?.numbers || [];
}

export async function loadMonth(datasetId: string, year: number, month: number): Promise<Record<DayKey, number[]>> {
  const db = await getDb();
  const monthStr = toMonthKey(year, month);
  // Get all entries for this datasetId and month using composite key range
  const range = IDBKeyRange.bound([datasetId, monthStr], [datasetId, monthStr + '\uffff']);
  const all: DayEntry[] = await db.getAll('entries', range);
  return Object.fromEntries(all.map(entry => [entry.date, entry.numbers]));
}

export async function loadYear(datasetId: string, year: number): Promise<Record<DayKey, number[]>> {
  const db = await getDb();
  const yearStr = toYearKey(year);
  // Range: all dates starting with year (e.g., 2025-) using composite key
  const range = IDBKeyRange.bound([datasetId, yearStr], [datasetId, yearStr + '\uffff']);
  const all: DayEntry[] = await db.getAll('entries', range);
  return Object.fromEntries(all.map(entry => [entry.date, entry.numbers]));
}

export async function loadAllDays(datasetId: string): Promise<DayEntry[]> {
  const db = await getDb();
  // Query using the datasetId index to get all entries for this dataset
  const all: DayEntry[] = await db.getAllFromIndex('entries', 'datasetId', datasetId);
  return all;
}

// Notes CRUD
export async function listNotes(datasetId: string): Promise<Note[]> {
  const db = await getDb();
  return await db.getAllFromIndex('notes', 'datasetId', datasetId);
}

export async function loadNote(datasetId: string, date: DateKey): Promise<Note | null> {
  const db = await getDb();
  const note = await db.get('notes', [datasetId, date]);
  return note ?? null;
}

export async function saveNote(datasetId: string, date: DateKey, text: string): Promise<Note> {
  const db = await getDb();
  const existing = await db.get('notes', [datasetId, date]) as Note | undefined;
  const now = Date.now();
  const note: Note = {
    datasetId,
    date,
    text,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const stamped = await putStamped('notes', note);
  await touchDataset(datasetId);
  return stamped;
}

function buildNoteKeySet(dateKey: DateKey): Set<DateKey> {
  const keys = new Set<DateKey>();
  keys.add(dateKey);

  if (isDayKey(dateKey)) {
    return keys;
  }

  if (isWeekKey(dateKey)) {
    const { year, week } = parseWeekKey(dateKey);
    getWeekDays(year, week).forEach((day) => keys.add(day));
    return keys;
  }

  if (isMonthKey(dateKey)) {
    const { year, month } = parseMonthKey(dateKey);
    getMonthDays(year, month).forEach((day) => keys.add(day));
    getMonthWeeks(year, month).forEach((weekKey) => keys.add(weekKey));
    return keys;
  }

  const year = parseYearKey(dateKey);
  getYearDays(year).forEach((day) => keys.add(day));
  getYearWeeks(year).forEach((weekKey) => keys.add(weekKey));
  getYearMonths(year).forEach((monthKey) => keys.add(monthKey));
  return keys;
}

export async function loadNotesMapByDateKey(datasetId: string, dateKey: DateKey): Promise<Record<DateKey, Note>> {
  const notes = await listNotes(datasetId);
  const keys = buildNoteKeySet(dateKey);
  return notes.reduce<Record<DateKey, Note>>((acc, note) => {
    if (keys.has(note.date)) {
      acc[note.date] = note;
    }
    return acc;
  }, {});
}


// Efficiently find the most recent populated entry before a given date for a dataset, then load the entire month for that entry
export async function findMostRecentPopulatedMonthBefore(datasetId: string, beforeDate: DayKey): Promise<Record<DayKey, number[]> | null> {
  const db = await getDb();
  const tx = db.transaction('entries', 'readonly');
  const store = tx.objectStore('entries');
  // Open a cursor in reverse order, ending before the target date
  const range = IDBKeyRange.bound([datasetId, '0000-00-00'], [datasetId, beforeDate], false, true);
  let cursor = await store.openCursor(range, 'prev');
  while (cursor) {
    if (cursor.value.numbers && cursor.value.numbers.length > 0) {
      // Found the most recent populated day
      const foundDate = cursor.value.date as DayKey;
      const { year, month } = parseDayKey(foundDate);
      // Load the entire month for that entry
      return await loadMonth(datasetId, year, month);
    }
    cursor = await cursor.continue();
  }
  return null;
}

// Sync: read everything and apply merges

/** The schema version of the database this code opens, written into sync files. */
export const DB_SCHEMA_VERSION = DB_VERSION;

/** Reads every synced record and deletion marker in one transaction, so the snapshot is consistent. */
export async function readSyncData(): Promise<SyncData> {
  const db = await getDb();
  const tx = db.transaction([...SYNC_STORES, 'deletions'], 'readonly');
  const records = {} as SyncData['records'];
  for (const name of SYNC_STORES) {
    records[name] = await tx.objectStore(name).getAll();
  }
  const deletions: Deletion[] = await tx.objectStore('deletions').getAll();
  await tx.done;
  return { records, deletions };
}

/**
 * Applies a merge's changes exactly as given (records keep the stamps they came with), in one
 * transaction: if any write fails, nothing changes.
 */
export async function applySyncChanges(changes: ChangeSet): Promise<void> {
  const db = await getDb();
  const tx = db.transaction([...SYNC_STORES, 'deletions'], 'readwrite');
  const deletions = tx.objectStore('deletions');
  try {
    for (const name of SYNC_STORES) {
      const store = tx.objectStore(name);
      for (const record of changes.put[name]) {
        await store.put(record);
        await deletions.delete(deletionId(name, recordKey(name, record)));
      }
      for (const key of changes.remove[name]) {
        await store.delete(storeKey(name, key));
      }
    }
    for (const deletion of changes.deletions) {
      await deletions.put(deletion);
    }
  } catch (err) {
    try { tx.abort(); } catch { /* already aborted by the failed request */ }
    await tx.done.catch(() => undefined);
    throw err;
  }
  await tx.done;
}

/** How many days have numbers, across all datasets. Cheap enough to call at startup. */
export async function countEntries(): Promise<number> {
  const db = await getDb();
  return await db.count('entries');
}
