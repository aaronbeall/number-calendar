import { useCallback, useEffect, useState } from 'react';
import { dismissHint, isHintDismissed, restoreHint, UI_HINTS, UI_STATE_EVENT, type UiHintId } from '@/lib/ui-state';

/**
 * A hint, banner or one-time tip the app should stop showing once dismissed.
 * Stays in sync when Preferences resets hints, and across tabs.
 */
export function useHint(id: UiHintId) {
  const [dismissed, setDismissed] = useState(() => isHintDismissed(id));

  useEffect(() => {
    const key = UI_HINTS[id].key;
    const sync = () => setDismissed(isHintDismissed(id));
    const onReset = (event: Event) => {
      if ((event as CustomEvent<{ keys: string[] }>).detail?.keys?.includes(key)) sync();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) sync();
    };
    sync();
    window.addEventListener(UI_STATE_EVENT, onReset);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(UI_STATE_EVENT, onReset);
      window.removeEventListener('storage', onStorage);
    };
  }, [id]);

  const dismiss = useCallback(() => dismissHint(id), [id]);
  const restore = useCallback(() => restoreHint(id), [id]);

  return { dismissed, dismiss, restore };
}
