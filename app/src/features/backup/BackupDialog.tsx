import { Button } from '@/components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { readAllStores } from '@/features/db/localdb';
import { useInstallApp } from '@/features/pwa/useInstallApp';
import { cn, getRelativeTime } from '@/lib/utils';
import { AlertTriangle, ArchiveRestore, Download, FileJson, HardDrive, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { downloadBackup, readBackupFile, restoreBackup } from './backup';
import { BackupError, summarizeBackup, type BackupFile, type BackupSummary } from './backup-format';
import { getLastBackupAt, subscribeBackupStatus } from './backup-status';
import { getStorageStatus, requestPersistentStorage, type StorageStatus } from '@/features/storage/persistent-storage';

const sectionClass = 'rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60';
const sectionTitle = 'text-sm font-semibold text-slate-900 dark:text-slate-100';
const muted = 'text-sm text-slate-500 dark:text-slate-400';

/**
 * Backup & restore: shows whether the browser will keep this site's data, downloads everything as
 * one file, and restores from one.
 */
export function BackupDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [current, setCurrent] = useState<BackupSummary | null>(null);
  const [backingUp, setBackingUp] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [askedForStorage, setAskedForStorage] = useState(false);
  const [pending, setPending] = useState<{ backup: BackupFile; summary: BackupSummary; fileName: string } | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastBackupAt = useSyncExternalStore(subscribeBackupStatus, getLastBackupAt, () => null);
  const installApp = useInstallApp();

  const refresh = useCallback(async () => {
    const [status, data] = await Promise.all([getStorageStatus(), readAllStores().catch(() => null)]);
    setStorage(status);
    setCurrent(data ? summarizeBackup({ createdAt: new Date().toISOString(), data, preferences: {} }) : null);
  }, []);

  useEffect(() => {
    if (!open) return;
    void refresh();
    setPending(null);
    setRestoreError(null);
    setAskedForStorage(false);
  }, [open, refresh]);

  const handleBackup = async () => {
    setBackingUp(true);
    try {
      const { fileName } = await downloadBackup();
      toast.success('Backup downloaded', { description: `${fileName}. Keep it somewhere safe, like a cloud drive or email.` });
      // Downloading also asks for persistent storage, so the status may have changed
      setTimeout(() => void refresh(), 500);
    } catch (err) {
      console.error('Backup failed', err);
      toast.error("Couldn't make a backup", { description: 'Something went wrong reading your data. Please try again.' });
    } finally {
      setBackingUp(false);
    }
  };

  const handleProtect = async () => {
    setRequesting(true);
    const granted = await requestPersistentStorage();
    setRequesting(false);
    setAskedForStorage(true);
    await refresh();
    if (granted) toast.success('Storage protected', { description: "Your browser won't clear your data on its own." });
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setRestoreError(null);
    setPending(null);
    try {
      const backup = await readBackupFile(file);
      setPending({ backup, summary: summarizeBackup(backup), fileName: file.name });
    } catch (err) {
      setRestoreError(err instanceof BackupError ? err.message : "This file couldn't be read.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRestore = async () => {
    if (!pending) return;
    setRestoring(true);
    try {
      await restoreBackup(pending.backup);
      toast.success('Backup restored');
      // Start fresh so every view (and the theme and other preferences) reads the restored data
      window.location.assign(`${import.meta.env.BASE_URL}app`);
    } catch (err) {
      console.error('Restore failed', err);
      setRestoring(false);
      setRestoreError('Restoring failed and nothing was changed. Your data on this device is as it was.');
    }
  };

  const hasData = !!current && (current.datasets > 0 || current.days > 0);

  return (
    <>
    <Dialog open={open} onOpenChange={restoring ? undefined : onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Backup &amp; restore</DialogTitle>
          <DialogDescription>
            Your numbers are stored only on this device. A backup file keeps them safe if this browser is cleared, and moves them to another device.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="-mx-1 space-y-3 px-1">
          <StorageCard
            status={storage}
            requesting={requesting}
            askedForStorage={askedForStorage}
            suggestInstall={installApp.canExplain && !installApp.isStandalone}
            onProtect={handleProtect}
            onInstall={installApp.install}
          />

          {/* Back up */}
          <section className={sectionClass} aria-labelledby="backup-title">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <Download className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="backup-title" className={sectionTitle}>Back up everything</h3>
                <p className={cn(muted, 'mt-0.5')}>
                  {current
                    ? hasData
                      ? <>One file with {describeContents(current)}, plus your preferences.</>
                      : <>Nothing to back up yet.</>
                    : <>&nbsp;</>}
                </p>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400" data-testid="last-backup">
                  {lastBackupAt
                    ? <>Last backup on this device: <span className="font-medium text-slate-700 dark:text-slate-300">{Date.now() - lastBackupAt < 60_000 ? 'just now' : getRelativeTime(lastBackupAt)}</span></>
                    : hasData
                      ? <span className="font-medium text-amber-700 dark:text-amber-400">Not backed up yet</span>
                      : null}
                </p>
              </div>
            </div>
            <Button className="mt-3 w-full gap-2" onClick={handleBackup} disabled={backingUp || !hasData}>
              {backingUp ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              Download backup
            </Button>
          </section>

          {/* Restore */}
          <section className={sectionClass} aria-labelledby="restore-title">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <ArchiveRestore className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="restore-title" className={sectionTitle}>Restore from a backup</h3>
                <p className={cn(muted, 'mt-0.5')}>Choose a Numbers Go Up backup file. It replaces everything on this device.</p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />

            {restoreError && (
              <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                {restoreError}
              </p>
            )}

            {pending ? (
              <div ref={(el) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })} className="mt-3 rounded-lg border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-500/30 dark:bg-amber-500/5">
                <div className="flex items-start gap-2">
                  <FileJson className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-500" />
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">{pending.fileName}</p>
                    <p className="text-slate-600 dark:text-slate-400">
                      Made {pending.summary.createdAt.getTime() > 0 ? formatDate(pending.summary.createdAt) : 'at an unknown time'} · {describeContents(pending.summary)}
                    </p>
                    {pending.summary.datasetNames.length > 0 && (
                      <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{pending.summary.datasetNames.join(', ')}</p>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-sm text-amber-800 dark:text-amber-300">
                  {hasData
                    ? <>This replaces the {plural(current!.datasets, 'calendar')} and preferences on this device. To keep a copy of them, download a backup first.</>
                    : <>This brings these calendars and preferences onto this device.</>}
                </p>
                <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button variant="ghost" onClick={() => setPending(null)} disabled={restoring}>Cancel</Button>
                  <Button
                    onClick={handleRestore}
                    disabled={restoring}
                    className={cn('gap-2', hasData && 'bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:text-white dark:hover:bg-red-500')}
                  >
                    {restoring && <Spinner className="h-4 w-4" />}
                    {hasData ? 'Replace my data' : 'Restore'}
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" className="mt-3 w-full gap-2" onClick={() => fileInputRef.current?.click()}>
                <FileJson className="h-4 w-4" />
                Choose backup file…
              </Button>
            )}
          </section>
        </DialogBody>

        <DialogFooter className="text-xs text-slate-500 dark:text-slate-400 sm:justify-start">
          <p>To bring numbers in from a spreadsheet, or save one calendar as CSV, use Import and Export in a calendar's menu.</p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {installApp.dialog}
    </>
  );
}

function StorageCard({
  status,
  requesting,
  askedForStorage,
  suggestInstall,
  onProtect,
  onInstall,
}: {
  status: StorageStatus | null;
  requesting: boolean;
  askedForStorage: boolean;
  suggestInstall: boolean;
  onProtect: () => void;
  onInstall: () => void;
}) {
  if (!status) {
    return <div className={cn(sectionClass, 'h-[84px] animate-pulse')} />;
  }
  const usage = status.usage != null ? `Using ${formatBytes(status.usage)} on this device.` : null;

  if (status.protection === 'persisted') {
    return (
      <section className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/25 dark:bg-emerald-500/5" data-testid="storage-status">
        <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">Storage is protected</h3>
          <p className="mt-0.5 text-sm text-emerald-800/80 dark:text-emerald-300/80">
            This browser won't clear your data on its own. {usage}
          </p>
          <p className="mt-1 text-xs text-emerald-800/70 dark:text-emerald-300/60">Clearing site data by hand still removes it, so keep a backup too.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-500/25 dark:bg-amber-500/5" data-testid="storage-status">
      <div className="flex items-start gap-3">
        {status.protection === 'unsupported'
          ? <HardDrive className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
          : <ShieldAlert className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />}
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
            {status.protection === 'unsupported' ? 'This browser decides what to keep' : 'Storage isn\'t protected yet'}
          </h3>
          <p className="mt-0.5 text-sm text-amber-900/80 dark:text-amber-200/80">
            The browser may clear your data when space runs low, or on iPhone after about a week without a visit. {usage}
          </p>
          {askedForStorage && (
            <p className="mt-1 text-xs text-amber-900/70 dark:text-amber-200/70">
              The browser said not yet. It usually agrees once you use the app regularly{suggestInstall ? ' or install it' : ''}. Backups keep you safe either way.
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-8">
        {status.protection === 'best-effort' && (
          <Button size="sm" variant="outline" className="gap-2 bg-white dark:bg-slate-900" onClick={onProtect} disabled={requesting}>
            {requesting ? <Spinner className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            Protect storage
          </Button>
        )}
        {suggestInstall && (
          <Button size="sm" variant="ghost" onClick={onInstall}>Install the app</Button>
        )}
      </div>
    </section>
  );
}

function plural(n: number, word: string) {
  return `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
}

function describeContents(summary: BackupSummary) {
  const parts = [plural(summary.datasets, 'calendar'), plural(summary.days, 'day')];
  if (summary.notes) parts.push(plural(summary.notes, 'note'));
  if (summary.goals) parts.push(plural(summary.goals, 'goal'));
  if (summary.images) parts.push(plural(summary.images, 'image'));
  return parts.length > 2 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts.join(' and ');
}

function formatDate(date: Date) {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
