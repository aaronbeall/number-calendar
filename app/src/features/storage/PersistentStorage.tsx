import { countEntries } from '@/features/db/localdb';
import { useEffect } from 'react';
import { requestPersistentStorage } from './persistent-storage';

/** Firefox shows a permission prompt for persistent storage; the other browsers decide quietly. */
const promptsForPersistence = () => typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);

/**
 * Asks the browser to keep this site's data on its own (no clearing when disk is low, and no
 * 7-day cleanup on iPhone). Renders nothing. Where the browser asks the person (Firefox), it waits
 * until there are numbers saved, so a first visit never sees a prompt. Saving numbers asks too
 * (see useSaveDay), so the first save is covered without waiting for the next visit.
 */
export function PersistentStorage() {
  useEffect(() => {
    let cancelled = false;
    if (!promptsForPersistence()) {
      void requestPersistentStorage();
      return;
    }
    countEntries()
      .then((count) => {
        if (!cancelled && count > 0) void requestPersistentStorage();
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);
  return null;
}
