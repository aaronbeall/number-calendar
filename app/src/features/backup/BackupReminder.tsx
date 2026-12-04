import { Spinner } from '@/components/ui/spinner';
import { countEntries } from '@/features/db/localdb';
import { installBannerShownThisSession } from '@/features/pwa/nudge';
import { getRelativeTime } from '@/lib/utils';
import { DatabaseBackup, Download, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { downloadBackup } from './backup';
import { getLastBackupAt, noteHasData, shouldRemindToBackup, snoozeBackupReminder } from './backup-status';
import { requestPersistentStorage } from './persistent-storage';

const BackupDialog = lazy(() => import('./BackupDialog').then(m => ({ default: m.BackupDialog })));

/** Wait until the person has had a look at their numbers before asking. */
const SHOW_DELAY_MS = 8000;

/**
 * Keeps data safe in the background: once there are numbers, asks the browser for persistent storage,
 * and now and then shows a small card suggesting a backup (a week after first use, then monthly).
 * It stays out of the way of the install banner, and "Later" quiets it for two weeks.
 */
export function BackupReminder() {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [lastBackupAt] = useState(getLastBackupAt);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    countEntries().then((entryCount) => {
      if (cancelled || entryCount === 0) return;
      noteHasData();
      void requestPersistentStorage();
      if (!shouldRemindToBackup({ entryCount })) return;
      timer = setTimeout(() => {
        if (!installBannerShownThisSession()) setVisible(true);
      }, SHOW_DELAY_MS);
    }).catch(() => undefined);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const later = () => {
    snoozeBackupReminder();
    setVisible(false);
  };

  const backUpNow = async () => {
    setBusy(true);
    try {
      const { fileName } = await downloadBackup();
      toast.success('Backup downloaded', { description: `${fileName}. Keep it somewhere safe, like a cloud drive or email.` });
      setVisible(false);
    } catch (err) {
      console.error('Backup failed', err);
      toast.error("Couldn't make a backup", { description: 'Please try again from the menu.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {visible && (
        <div
          role="dialog"
          aria-labelledby="backup-reminder-title"
          className="fixed inset-x-3 bottom-3 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15 sm:left-auto sm:right-4 sm:bottom-4 sm:w-[360px] dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40 animate-in fade-in slide-in-from-bottom-6 duration-500"
        >
          <button
            onClick={later}
            className="absolute right-2 top-2 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Remind me later"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex gap-3 p-4 pr-10">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <DatabaseBackup className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p id="backup-reminder-title" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {lastBackupAt ? 'Time for a fresh backup' : 'Back up your numbers'}
              </p>
              <p className="mt-1 text-sm leading-snug text-slate-600 dark:text-slate-400">
                {lastBackupAt
                  ? <>Your last backup was {getRelativeTime(lastBackupAt)}. Your numbers live only in this browser, so save a new copy somewhere safe.</>
                  : <>Your numbers live only in this browser. Save a backup file somewhere safe in case it's ever cleared.</>}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
            <button
              onClick={() => { setVisible(false); setDialogOpen(true); }}
              className="mr-auto cursor-pointer text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
            >
              Options
            </button>
            <button onClick={later} className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800">
              Later
            </button>
            <button
              onClick={backUpNow}
              disabled={busy}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {busy ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              Back up now
            </button>
          </div>
        </div>
      )}
      {dialogOpen && (
        <Suspense fallback={null}>
          <BackupDialog open={dialogOpen} onOpenChange={setDialogOpen} />
        </Suspense>
      )}
    </>
  );
}
