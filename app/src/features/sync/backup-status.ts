/**
 * Small bits of device state for backups, kept in localStorage under `ngu:backup-*` so they are never
 * copied into a backup themselves.
 */
const LAST_BACKUP_KEY = 'ngu:backup-last-at';
const DATA_SINCE_KEY = 'ngu:backup-data-since';
const SNOOZED_KEY = 'ngu:backup-reminder-snoozed-at';

const DAY = 24 * 60 * 60 * 1000;
/** Ask for a first backup once someone has been using the app with real data for a week. */
export const FIRST_REMINDER_DAYS = 7;
/** After that, nudge again when the last backup is a month old. */
export const REMINDER_INTERVAL_DAYS = 30;
/** "Later" keeps the reminder away for two weeks. */
export const SNOOZE_DAYS = 14;
/** Don't nag about a calendar with only a handful of days in it. */
export const MIN_ENTRIES = 5;

function safe<T>(fn: () => T, fallback: T): T {
  try { return fn(); } catch { return fallback; }
}

function readTime(key: string): number | null {
  return safe(() => {
    const value = Number(localStorage.getItem(key) || 0);
    return value > 0 ? value : null;
  }, null);
}

function writeTime(key: string, at: number) {
  safe(() => localStorage.setItem(key, String(at)), undefined);
}

export function getLastBackupAt() {
  return readTime(LAST_BACKUP_KEY);
}

export function recordBackup(now = Date.now()) {
  writeTime(LAST_BACKUP_KEY, now);
  emit();
}

export function snoozeBackupReminder(now = Date.now()) {
  writeTime(SNOOZED_KEY, now);
}

/** Remembers when this device first had data, so the first reminder can wait a week. */
export function noteHasData(now = Date.now()) {
  const since = readTime(DATA_SINCE_KEY);
  if (since) return since;
  writeTime(DATA_SINCE_KEY, now);
  return now;
}

export function shouldRemindToBackup({
  entryCount,
  now = Date.now(),
  lastBackupAt = getLastBackupAt(),
  dataSince = readTime(DATA_SINCE_KEY),
  snoozedAt = readTime(SNOOZED_KEY),
}: {
  entryCount: number;
  now?: number;
  lastBackupAt?: number | null;
  dataSince?: number | null;
  snoozedAt?: number | null;
}) {
  if (entryCount < MIN_ENTRIES) return false;
  if (snoozedAt && now - snoozedAt < SNOOZE_DAYS * DAY) return false;
  if (lastBackupAt) return now - lastBackupAt >= REMINDER_INTERVAL_DAYS * DAY;
  return !!dataSince && now - dataSince >= FIRST_REMINDER_DAYS * DAY;
}

// Lets open views (the backup dialog) update when a backup is made elsewhere.
const listeners = new Set<() => void>();
function emit() { listeners.forEach(l => l()); }
export function subscribeBackupStatus(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
