import { describe, expect, it } from 'vitest';
import { FIRST_REMINDER_DAYS, REMINDER_INTERVAL_DAYS, shouldRemindToBackup, SNOOZE_DAYS } from '../backup-status';

const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 11, 4);

describe('backup reminder', () => {
  it('waits for real data and a week of use before the first reminder', () => {
    expect(shouldRemindToBackup({ entryCount: 2, now, lastBackupAt: null, dataSince: now - 30 * DAY, snoozedAt: null })).toBe(false);
    expect(shouldRemindToBackup({ entryCount: 20, now, lastBackupAt: null, dataSince: now - 2 * DAY, snoozedAt: null })).toBe(false);
    expect(shouldRemindToBackup({ entryCount: 20, now, lastBackupAt: null, dataSince: now - FIRST_REMINDER_DAYS * DAY, snoozedAt: null })).toBe(true);
  });

  it('reminds again once the last sync file is a month old', () => {
    expect(shouldRemindToBackup({ entryCount: 20, now, lastBackupAt: now - 10 * DAY, dataSince: now - 90 * DAY, snoozedAt: null })).toBe(false);
    expect(shouldRemindToBackup({ entryCount: 20, now, lastBackupAt: now - REMINDER_INTERVAL_DAYS * DAY, dataSince: now - 90 * DAY, snoozedAt: null })).toBe(true);
  });

  it('stays quiet for two weeks after "Later"', () => {
    const base = { entryCount: 20, now, lastBackupAt: null, dataSince: now - 90 * DAY };
    expect(shouldRemindToBackup({ ...base, snoozedAt: now - DAY })).toBe(false);
    expect(shouldRemindToBackup({ ...base, snoozedAt: now - (SNOOZE_DAYS + 1) * DAY })).toBe(true);
  });
});
