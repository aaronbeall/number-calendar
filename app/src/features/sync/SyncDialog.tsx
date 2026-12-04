import { Button } from '@/components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { readSyncData } from '@/features/db/localdb';
import { useInstallApp } from '@/features/pwa/useInstallApp';
import { getStorageStatus, requestPersistentStorage, type StorageStatus } from '@/features/storage/persistent-storage';
import { cn, getRelativeTime } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowDownUp, Cloud, Download, FileJson, GitMerge, HardDrive, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { downloadSyncFile, mergeSyncFile, previewSyncFile, readSyncFile } from './actions';
import { getLastBackupAt, subscribeBackupStatus } from './backup-status';
import type { MergeStats } from './merge';
import { SnapshotError, summarizeData, type SnapshotSummary, type SyncSnapshot } from './snapshot';

const sectionClass = 'rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60';
const sectionTitle = 'text-sm font-semibold text-slate-900 dark:text-slate-100';
const muted = 'text-sm text-slate-500 dark:text-slate-400';

type PendingMerge = { snapshot: SyncSnapshot; summary: SnapshotSummary; stats: MergeStats; fileName: string };

/**
 * Sync & backup: whether the browser will keep this site's data, saving a sync file (a full backup
 * that also carries deletions), merging one in, and the automatic sync that's on the way.
 */
export function SyncDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [current, setCurrent] = useState<SnapshotSummary | null>(null);
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [askedForStorage, setAskedForStorage] = useState(false);
  const [pending, setPending] = useState<PendingMerge | null>(null);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastSavedAt = useSyncExternalStore(subscribeBackupStatus, getLastBackupAt, () => null);
  const installApp = useInstallApp();
  const queryClient = useQueryClient();

  const refresh = useCallback(async () => {
    const [status, data] = await Promise.all([getStorageStatus(), readSyncData().catch(() => null)]);
    setStorage(status);
    setCurrent(data ? summarizeData(data) : null);
  }, []);

  useEffect(() => {
    if (!open) return;
    void refresh();
    setPending(null);
    setMergeError(null);
    setAskedForStorage(false);
  }, [open, refresh]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { fileName } = await downloadSyncFile();
      toast.success('Sync file downloaded', { description: `${fileName} is also a full backup. Keep it somewhere safe, like a cloud drive or email.` });
      // Saving also asks for persistent storage, so the status may have changed
      setTimeout(() => void refresh(), 500);
    } catch (err) {
      console.error('Saving sync file failed', err);
      toast.error("Couldn't save a sync file", { description: 'Something went wrong reading your data. Please try again.' });
    } finally {
      setSaving(false);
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
    setMergeError(null);
    setPending(null);
    try {
      const snapshot = await readSyncFile(file);
      const preview = await previewSyncFile(snapshot);
      setPending({ snapshot, summary: summarizeData(snapshot.data), stats: preview.stats, fileName: file.name });
    } catch (err) {
      setMergeError(err instanceof SnapshotError ? err.message : "This file couldn't be read.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleMerge = async () => {
    if (!pending) return;
    setMerging(true);
    try {
      const stats = await mergeSyncFile(pending.snapshot);
      // Every view reads from the database through react-query: refetch them all
      await queryClient.invalidateQueries();
      toast.success('Sync file merged', { description: describeStats(stats) });
      onOpenChange(false);
    } catch (err) {
      console.error('Merge failed', err);
      setMergeError('Merging failed and nothing was changed. Your data on this device is as it was.');
    } finally {
      setMerging(false);
    }
  };

  const hasData = !!current && (current.datasets > 0 || current.days > 0);
  const nothingToMerge = !!pending && totalChanges(pending.stats) === 0;

  return (
    <>
    <Dialog open={open} onOpenChange={merging ? undefined : onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Sync &amp; backup</DialogTitle>
          <DialogDescription>
            Your numbers are stored only on this device. A sync file carries every change, deletions included, so you can merge it into another device or back into this one.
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

          {/* Save */}
          <section className={sectionClass} aria-labelledby="sync-save-title">
            <div className="flex items-start gap-3">
              <IconTile className="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"><Download className="h-4 w-4" /></IconTile>
              <div className="min-w-0 flex-1">
                <h3 id="sync-save-title" className={sectionTitle}>Save a sync file</h3>
                <p className={cn(muted, 'mt-0.5')}>
                  {current
                    ? hasData
                      ? <>{describeContents(current)}, in one file. It's also a full backup.</>
                      : <>Nothing to save yet.</>
                    : <>&nbsp;</>}
                </p>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400" data-testid="last-saved">
                  {lastSavedAt
                    ? <>Last saved on this device: <span className="font-medium text-slate-700 dark:text-slate-300">{Date.now() - lastSavedAt < 60_000 ? 'just now' : getRelativeTime(lastSavedAt)}</span></>
                    : hasData
                      ? <span className="font-medium text-amber-700 dark:text-amber-400">Not saved yet</span>
                      : null}
                </p>
              </div>
            </div>
            <Button className="mt-3 w-full gap-2" onClick={handleSave} disabled={saving || !hasData}>
              {saving ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              Download sync file
            </Button>
          </section>

          {/* Merge */}
          <section className={sectionClass} aria-labelledby="sync-merge-title">
            <div className="flex items-start gap-3">
              <IconTile className="bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400"><GitMerge className="h-4 w-4" /></IconTile>
              <div className="min-w-0 flex-1">
                <h3 id="sync-merge-title" className={sectionTitle}>Merge a sync file</h3>
                <p className={cn(muted, 'mt-0.5')}>Bring in what's new from another device or an older file. Nothing is duplicated, and if the same day changed on both, the numbers from both are kept.</p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />

            {mergeError && (
              <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                {mergeError}
              </p>
            )}

            {pending ? (
              <div ref={(el) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })} className="mt-3 rounded-lg border border-violet-200 bg-violet-50/50 p-3 dark:border-violet-500/30 dark:bg-violet-500/5" data-testid="merge-preview">
                <div className="flex items-start gap-2">
                  <FileJson className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-500" />
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">{pending.fileName}</p>
                    <p className="text-slate-600 dark:text-slate-400">
                      Saved {formatDate(new Date(pending.snapshot.createdAt))} · {describeContents(pending.summary)}
                    </p>
                  </div>
                </div>
                {nothingToMerge ? (
                  <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">This device already has everything in this file.</p>
                ) : (
                  <ul className="mt-3 grid grid-cols-3 gap-2 text-center" aria-label="What merging changes here">
                    <StatTile label="new" value={pending.stats.added} tone="positive" />
                    <StatTile label="updated" value={pending.stats.updated} tone="neutral" />
                    <StatTile label="removed" value={pending.stats.deleted} tone="negative" />
                  </ul>
                )}
                {pending.stats.conflicts > 0 && (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                    {plural(pending.stats.conflicts, 'record')} changed on both. Days keep the numbers from both; for anything else the newer edit wins.
                  </p>
                )}
                <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button variant="ghost" onClick={() => setPending(null)} disabled={merging}>{nothingToMerge ? 'Close' : 'Cancel'}</Button>
                  {!nothingToMerge && (
                    <Button onClick={handleMerge} disabled={merging} className="gap-2">
                      {merging ? <Spinner className="h-4 w-4" /> : <GitMerge className="h-4 w-4" />}
                      Merge into this device
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <Button variant="outline" className="mt-3 w-full gap-2" onClick={() => fileInputRef.current?.click()}>
                <FileJson className="h-4 w-4" />
                Choose sync file…
              </Button>
            )}
          </section>

          {/* Automatic sync: on the way */}
          <section className={sectionClass} aria-labelledby="sync-auto-title">
            <h3 id="sync-auto-title" className={sectionTitle}>Automatic sync</h3>
            <p className={cn(muted, 'mt-0.5')}>Keep every device up to date on its own, using the same merge.</p>
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              <ComingSoonRow icon={<ArrowDownUp className="h-4 w-4" />} name="Dropbox" detail="Your own Dropbox keeps the shared copy" badge="Free" />
              <ComingSoonRow icon={<Cloud className="h-4 w-4" />} name="Numbers Go Up Cloud" detail="Sign in on any device, nothing to set up" badge="Plus" />
            </ul>
          </section>

          <p className="px-1 text-xs text-slate-500 dark:text-slate-400">
            To bring numbers in from a spreadsheet, or save one calendar as CSV, use Import and Export in a calendar's menu.
          </p>
        </DialogBody>
      </DialogContent>
    </Dialog>
    {installApp.dialog}
    </>
  );
}

function IconTile({ className, children }: { className: string; children: React.ReactNode }) {
  return <div className={cn('flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg', className)}>{children}</div>;
}

function StatTile({ label, value, tone }: { label: string; value: number; tone: 'positive' | 'neutral' | 'negative' }) {
  const color = value === 0
    ? 'text-slate-400 dark:text-slate-500'
    : tone === 'positive' ? 'text-emerald-600 dark:text-emerald-400' : tone === 'negative' ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100';
  return (
    <li className="rounded-lg bg-white px-2 py-2 dark:bg-slate-900">
      <div className={cn('text-lg font-semibold tabular-nums leading-tight', color)}>{value.toLocaleString()}</div>
      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
    </li>
  );
}

function ComingSoonRow({ icon, name, detail, badge }: { icon: React.ReactNode; name: string; detail: string; badge: string }) {
  return (
    <li className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
          {name}
          <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
            badge === 'Plus' ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300')}>{badge}</span>
        </p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{detail}</p>
      </div>
      <span className="text-xs font-medium text-slate-400 dark:text-slate-500">Soon</span>
    </li>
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
            {status.protection === 'unsupported' ? 'This browser decides what to keep' : "Storage isn't protected yet"}
          </h3>
          <p className="mt-0.5 text-sm text-amber-900/80 dark:text-amber-200/80">
            The browser may clear your data when space runs low, or on iPhone after about a week without a visit. {usage}
          </p>
          {askedForStorage && (
            <p className="mt-1 text-xs text-amber-900/70 dark:text-amber-200/70">
              The browser said not yet. It usually agrees once you use the app regularly{suggestInstall ? ' or install it' : ''}. A sync file keeps you safe either way.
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

function describeContents(summary: SnapshotSummary) {
  const parts = [plural(summary.datasets, 'calendar'), plural(summary.days, 'day')];
  if (summary.notes) parts.push(plural(summary.notes, 'note'));
  if (summary.goals) parts.push(plural(summary.goals, 'goal'));
  if (summary.images) parts.push(plural(summary.images, 'image'));
  return parts.length > 2 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts.join(' and ');
}

function totalChanges(stats: MergeStats) {
  return stats.added + stats.updated + stats.deleted + stats.deduped;
}

function describeStats(stats: MergeStats) {
  if (totalChanges(stats) === 0) return 'Everything was already here.';
  const parts: string[] = [];
  if (stats.added) parts.push(`${stats.added.toLocaleString()} new`);
  if (stats.updated) parts.push(`${stats.updated.toLocaleString()} updated`);
  if (stats.deleted) parts.push(`${stats.deleted.toLocaleString()} removed`);
  return `${parts.join(', ')}.`;
}

function formatDate(date: Date) {
  return date.getTime() > 0
    ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : 'at an unknown time';
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
