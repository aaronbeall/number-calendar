// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { StoreRecords } from '@/features/db/localdb';
import { applyPreferences, BackupError, backupFileName, buildBackup, collectPreferences, parseBackup, summarizeBackup } from '../backup-format';
import { FIRST_REMINDER_DAYS, REMINDER_INTERVAL_DAYS, shouldRemindToBackup, SNOOZE_DAYS } from '../backup-status';

const DAY = 24 * 60 * 60 * 1000;

const data: StoreRecords = {
  datasets: [{ id: 'a', name: 'Weight' }, { id: 'b', name: 'Steps' }],
  entries: [
    { datasetId: 'a', date: '2026-12-01', numbers: [1, 2] },
    { datasetId: 'a', date: '2026-12-02', numbers: [] },
    { datasetId: 'b', date: '2026-12-01', numbers: [5000] },
  ],
  notes: [{ datasetId: 'a', date: '2026-12-01', text: 'hi', createdAt: 1, updatedAt: 1 }],
  images: [],
  goals: [{ id: 'g1', datasetId: 'a' }, { id: 'g2', datasetId: 'a', archived: true }],
  achievements: [],
};

describe('backup file', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips data and preferences through JSON', () => {
    const backup = buildBackup(data, { theme: '"dark"' }, 9, new Date('2026-12-04T10:00:00Z'));
    const parsed = parseBackup(JSON.stringify(backup), 9);
    expect(parsed.data).toEqual(data);
    expect(parsed.preferences).toEqual({ theme: '"dark"' });
    expect(parsed.createdAt).toBe('2026-12-04T10:00:00.000Z');
  });

  it('summarizes what a backup holds', () => {
    const summary = summarizeBackup(buildBackup(data, {}, 9));
    expect(summary).toMatchObject({ datasets: 2, days: 2, notes: 1, goals: 1, images: 0, datasetNames: ['Weight', 'Steps'] });
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('not json', 9)).toThrow(BackupError);
    expect(() => parseBackup('[["date","value"]]', 9)).toThrow(/isn't a Numbers Go Up backup/);
    expect(() => parseBackup(JSON.stringify({ format: 'numbers-go-up-backup', version: 1, schemaVersion: 9, data: { entries: [{ date: 1 }] } }), 9)).toThrow(/damaged/);
  });

  it('rejects backups from a newer version', () => {
    const backup = buildBackup(data, {}, 10);
    expect(() => parseBackup(JSON.stringify(backup), 9)).toThrow(/newer version/);
  });

  it('treats missing stores as empty', () => {
    const parsed = parseBackup(JSON.stringify({ format: 'numbers-go-up-backup', version: 1, schemaVersion: 9, createdAt: 'x', data: { datasets: [] } }), 9);
    expect(parsed.data.entries).toEqual([]);
    expect(parsed.data.goals).toEqual([]);
  });

  it('keeps device-only keys out of backups and restores', () => {
    localStorage.setItem('theme', '"dark"');
    localStorage.setItem('showTips', 'false');
    localStorage.setItem('ngu:visits', '4');
    localStorage.setItem('ngu:backup-last-at', '123');
    expect(collectPreferences(localStorage)).toEqual({ theme: '"dark"', showTips: 'false' });

    applyPreferences(localStorage, { theme: '"light"', 'ngu:visits': '99' });
    expect(localStorage.getItem('theme')).toBe('"light"');
    expect(localStorage.getItem('showTips')).toBeNull();
    expect(localStorage.getItem('ngu:visits')).toBe('4');
    expect(localStorage.getItem('ngu:backup-last-at')).toBe('123');
  });

  it('names files by local date', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('numbers-go-up-backup-2026-01-05.json');
  });
});

describe('backup reminder', () => {
  const now = Date.UTC(2026, 11, 4);

  it('waits for real data and a week of use before the first reminder', () => {
    expect(shouldRemindToBackup({ entryCount: 2, now, lastBackupAt: null, dataSince: now - 30 * DAY, snoozedAt: null })).toBe(false);
    expect(shouldRemindToBackup({ entryCount: 20, now, lastBackupAt: null, dataSince: now - 2 * DAY, snoozedAt: null })).toBe(false);
    expect(shouldRemindToBackup({ entryCount: 20, now, lastBackupAt: null, dataSince: now - FIRST_REMINDER_DAYS * DAY, snoozedAt: null })).toBe(true);
  });

  it('reminds again once the last backup is a month old', () => {
    expect(shouldRemindToBackup({ entryCount: 20, now, lastBackupAt: now - 10 * DAY, dataSince: now - 90 * DAY, snoozedAt: null })).toBe(false);
    expect(shouldRemindToBackup({ entryCount: 20, now, lastBackupAt: now - REMINDER_INTERVAL_DAYS * DAY, dataSince: now - 90 * DAY, snoozedAt: null })).toBe(true);
  });

  it('stays quiet for two weeks after "Later"', () => {
    const base = { entryCount: 20, now, lastBackupAt: null, dataSince: now - 90 * DAY };
    expect(shouldRemindToBackup({ ...base, snoozedAt: now - DAY })).toBe(false);
    expect(shouldRemindToBackup({ ...base, snoozedAt: now - (SNOOZE_DAYS + 1) * DAY })).toBe(true);
  });
});
